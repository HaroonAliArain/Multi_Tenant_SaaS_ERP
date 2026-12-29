import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { EJSON } from "bson";
import mongoose from "mongoose";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

import { decryptBackupBuffer, decryptBackupFileToGzip } from "../utils/backupEncryption.js";
import { createR2Client, getBackupConfig } from "./cloudBackupService.js";

const collectBuffer = async (stream, maxBytes) => {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of stream) {
        bytes += chunk.length;
        if (bytes > maxBytes) throw new Error("Encrypted backup manifest exceeds the size limit");
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
};

const validateBackupId = (backupId) => {
    if (typeof backupId !== "string" || !/^[A-Za-z0-9T-Z-]+$/.test(backupId)) {
        throw new Error("A valid backup ID is required");
    }
};

const validateManifest = (manifest, backupId, backupPrefix) => {
    if (
        manifest?.formatVersion !== 1
        || manifest.backupId !== backupId
        || !Array.isArray(manifest.collections)
        || !Array.isArray(manifest.tenants)
        || typeof manifest.platformDatabase !== "string"
    ) {
        throw new Error("Backup manifest is invalid or unsupported");
    }

    const seen = new Set();
    for (const item of manifest.collections) {
        if (
            typeof item.databaseName !== "string"
            || !/^[A-Za-z0-9_-]+$/.test(item.databaseName)
            || typeof item.collectionName !== "string"
            || !/^[A-Za-z0-9_.-]+$/.test(item.collectionName)
            || typeof item.objectKey !== "string"
            || !item.objectKey.startsWith(`${backupPrefix}/`)
        ) {
            throw new Error("Backup manifest contains an invalid collection reference");
        }

        const collectionId = `${item.databaseName}/${item.collectionName}`;
        if (seen.has(collectionId)) throw new Error("Backup manifest contains duplicate collections");
        seen.add(collectionId);
        const expectedKey = [
            backupPrefix,
            encodeURIComponent(item.databaseName),
            `${encodeURIComponent(item.collectionName)}.jsonl.gz.enc`,
        ].join("/");
        if (item.objectKey !== expectedKey) {
            throw new Error("Backup manifest contains an unexpected object key");
        }
    }
};

const restoreCloudBackup = async ({
    backupId,
    targetDatabasePrefix,
    connection = mongoose.connection,
    client,
    environment = process.env,
} = {}) => {
    validateBackupId(backupId);
    if (
        typeof targetDatabasePrefix !== "string"
        || !/^[A-Za-z0-9_-]{1,30}$/.test(targetDatabasePrefix)
    ) {
        throw new Error("Target database prefix must be 1-30 alphanumeric, underscore or hyphen characters");
    }
    if (!connection?.db) throw new Error("Connect to the target MongoDB before restoring a backup");

    const config = getBackupConfig(environment);
    const s3Client = client || createR2Client(config);
    const backupPrefix = `${config.prefix}/${backupId}`;
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "erp-restore-"));

    try {
        const manifestKey = `${backupPrefix}/manifest.json.enc`;
        const manifestResponse = await s3Client.send(new GetObjectCommand({
            Bucket: config.bucket,
            Key: manifestKey,
        }));
        const manifestEnvelope = await collectBuffer(manifestResponse.Body, 5 * 1024 * 1024);
        const manifest = EJSON.parse(
            decryptBackupBuffer(manifestEnvelope, config.encryptionKey).toString("utf8")
        );
        validateManifest(manifest, backupId, backupPrefix);

        const databaseNames = [
            manifest.platformDatabase,
            ...manifest.tenants.map((tenant) => tenant.databaseName),
        ];
        for (const databaseName of databaseNames) {
            if (typeof databaseName !== "string" || !/^[A-Za-z0-9_-]+$/.test(databaseName)) {
                throw new Error("Backup manifest contains an invalid database name");
            }
        }
        for (const item of manifest.collections) {
            if (!databaseNames.includes(item.databaseName)) {
                throw new Error("Backup manifest references an unknown database");
            }
        }

        const uniqueDatabaseNames = [...new Set(databaseNames)];
        const databaseMap = new Map(
            uniqueDatabaseNames.map((name, index) => [
                name,
                `${targetDatabasePrefix}_${index + 1}`,
            ])
        );
        const targetDatabases = new Map(
            [...databaseMap].map(([sourceName, targetName]) => [
                sourceName,
                connection.useDb(targetName, { useCache: true }).db,
            ])
        );

        for (const targetDatabase of targetDatabases.values()) {
            if ((await targetDatabase.listCollections({}, { nameOnly: true }).toArray()).length) {
                throw new Error("Restore target databases must be empty; choose a new target prefix");
            }
        }

        const stagedCollections = [];
        for (const collection of manifest.collections) {
            const encryptedPath = path.join(tempDir, `${stagedCollections.length}.enc`);
            const gzipPath = path.join(tempDir, `${stagedCollections.length}.jsonl.gz`);
            const response = await s3Client.send(new GetObjectCommand({
                Bucket: config.bucket,
                Key: collection.objectKey,
            }));

            await pipeline(response.Body, createWriteStream(encryptedPath, { flags: "wx" }));
            await decryptBackupFileToGzip(encryptedPath, gzipPath, config.encryptionKey);
            stagedCollections.push({ ...collection, gzipPath });
        }

        const restoredCounts = {};
        for (const item of stagedCollections) {
            const targetDatabase = targetDatabases.get(item.databaseName);
            const targetCollection = targetDatabase.collection(item.collectionName);
            await targetDatabase.createCollection(item.collectionName);

            const lines = createInterface({
                input: createReadStream(item.gzipPath).pipe(createGunzip()),
                crlfDelay: Infinity,
            });
            let batch = [];
            let restored = 0;

            for await (const line of lines) {
                if (!line.trim()) continue;
                const document = EJSON.parse(line);
                if (item.collectionName === "tenants" && document.databaseName) {
                    document.databaseName = databaseMap.get(document.databaseName) || document.databaseName;
                }
                batch.push(document);
                if (batch.length === 500) {
                    await targetCollection.insertMany(batch, { ordered: true });
                    restored += batch.length;
                    batch = [];
                }
            }

            if (batch.length) {
                await targetCollection.insertMany(batch, { ordered: true });
                restored += batch.length;
            }

            for (const index of item.indexes || []) {
                await targetCollection.createIndex(index.key, {
                    ...index.options,
                    name: index.name,
                });
            }

            if (restored !== item.documentCount) {
                throw new Error(`Restored document count mismatch for ${item.databaseName}/${item.collectionName}`);
            }
            restoredCounts[`${item.databaseName}/${item.collectionName}`] = restored;
        }

        return {
            backupId,
            databaseMap: Object.fromEntries(databaseMap),
            restoredCounts,
        };
    } finally {
        await rm(tempDir, { recursive: true, force: true });
        if (!client) s3Client.destroy();
    }
};

export { restoreCloudBackup };
