import { createReadStream } from "node:fs";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { EJSON } from "bson";
import mongoose from "mongoose";

import logger from "../utils/logger.js";
import { encryptStreamToFile, parseBackupKey } from "../utils/backupEncryption.js";

const getBackupConfig = (environment = process.env) => {
    const required = [
        "R2_ACCOUNT_ID",
        "R2_ACCESS_KEY_ID",
        "R2_SECRET_ACCESS_KEY",
        "R2_BUCKET_NAME",
        "BACKUP_ENCRYPTION_KEY",
    ];
    const missing = required.filter((name) => !environment[name]);
    if (missing.length) {
        throw new Error(`Missing required R2 backup configuration: ${missing.join(", ")}`);
    }

    const prefix = environment.R2_BACKUP_PREFIX || "erp-backups";
    if (!/^[A-Za-z0-9/_=-]+$/.test(prefix) || prefix.includes("..")) {
        throw new Error("R2_BACKUP_PREFIX contains unsupported characters");
    }

    return {
        accountId: environment.R2_ACCOUNT_ID,
        accessKeyId: environment.R2_ACCESS_KEY_ID,
        secretAccessKey: environment.R2_SECRET_ACCESS_KEY,
        bucket: environment.R2_BUCKET_NAME,
        prefix: prefix.replace(/^\/+|\/+$/g, ""),
        encryptionKey: parseBackupKey(environment.BACKUP_ENCRYPTION_KEY),
    };
};

const createR2Client = (config) => new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
    },
});

const getDatabaseCollections = async (database) => {
    const collections = await database.listCollections({}, { nameOnly: true }).toArray();
    return collections
        .map(({ name }) => name)
        .filter((name) => !name.startsWith("system."))
        .sort();
};

const assertDatabaseName = (databaseName) => {
    if (typeof databaseName !== "string" || !/^[A-Za-z0-9_-]+$/.test(databaseName)) {
        throw new Error("A tenant has an invalid databaseName; backup stopped");
    }
};

const uploadEncryptedCollection = async ({
    database,
    databaseName,
    collectionName,
    objectKey,
    tempDir,
    config,
    client,
}) => {
    const encryptedPath = path.join(tempDir, `${randomUUID()}.enc`);
    const cursor = database.collection(collectionName).find({});
    let documentCount = 0;
    const indexes = (await database.collection(collectionName).indexes())
        .filter((index) => index.name !== "_id_")
        .map(({ key, name, ...options }) => ({
            key,
            name,
            options: Object.fromEntries(
                Object.entries(options).filter(([option]) => !["ns", "v", "background"].includes(option))
            ),
        }));
    const source = Readable.from((async function* streamDocuments() {
        try {
            for await (const document of cursor) {
                documentCount += 1;
                yield `${EJSON.stringify(document, { relaxed: false })}\n`;
            }
        } finally {
            await cursor.close();
        }
    }()));

    const size = await encryptStreamToFile(
        source,
        encryptedPath,
        config.encryptionKey
    );

    await client.send(new PutObjectCommand({
        Bucket: config.bucket,
        Key: objectKey,
        Body: createReadStream(encryptedPath),
        ContentLength: size,
        ContentType: "application/octet-stream",
    }));

    return { databaseName, collectionName, objectKey, documentCount, indexes };
};

const runCloudBackup = async ({
    connection = mongoose.connection,
    client,
    environment = process.env,
    now = new Date(),
} = {}) => {
    if (!connection?.db) {
        throw new Error("Connect to MongoDB before starting a Cloudflare R2 backup");
    }

    const config = getBackupConfig(environment);
    const s3Client = client || createR2Client(config);
    const backupId = now.toISOString().replace(/[:.]/g, "-");
    const backupPrefix = `${config.prefix}/${backupId}`;
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "erp-backup-"));

    try {
        const tenantRecords = await connection.db
            .collection("tenants")
            .find({})
            .project({ _id: 0, tenantId: 1, companyName: 1, slug: 1, databaseName: 1 })
            .toArray();
        const manifest = {
            formatVersion: 1,
            backupId,
            createdAt: now.toISOString(),
            platformDatabase: connection.db.databaseName,
            tenants: tenantRecords.map((tenant) => ({
                tenantId: tenant.tenantId,
                companyName: tenant.companyName,
                slug: tenant.slug,
                databaseName: tenant.databaseName,
            })),
            collections: [],
        };

        const databases = [{
            databaseName: connection.db.databaseName,
            database: connection.db,
        }];
        const tenantDatabaseNames = new Set();

        for (const tenant of tenantRecords) {
            assertDatabaseName(tenant.databaseName);
            if (tenantDatabaseNames.has(tenant.databaseName)) {
                throw new Error("Duplicate tenant databaseName found; backup stopped");
            }
            tenantDatabaseNames.add(tenant.databaseName);
            databases.push({
                databaseName: tenant.databaseName,
                database: connection.useDb(tenant.databaseName, { useCache: true }).db,
            });
        }

        for (const { databaseName, database } of databases) {
            for (const collectionName of await getDatabaseCollections(database)) {
                const objectKey = [
                    backupPrefix,
                    encodeURIComponent(databaseName),
                    `${encodeURIComponent(collectionName)}.jsonl.gz.enc`,
                ].join("/");

                manifest.collections.push(await uploadEncryptedCollection({
                    database,
                    databaseName,
                    collectionName,
                    objectKey,
                    tempDir,
                    config,
                    client: s3Client,
                }));
            }
        }

        const manifestPath = path.join(tempDir, "manifest.enc");
        const manifestBuffer = Buffer.from(EJSON.stringify(manifest, { relaxed: false }));
        const manifestSize = await encryptStreamToFile(
            Readable.from([manifestBuffer]),
            manifestPath,
            config.encryptionKey,
            { compress: false }
        );
        const manifestKey = `${backupPrefix}/manifest.json.enc`;

        await s3Client.send(new PutObjectCommand({
            Bucket: config.bucket,
            Key: manifestKey,
            Body: createReadStream(manifestPath),
            ContentLength: manifestSize,
            ContentType: "application/octet-stream",
        }));

        logger.info("Encrypted Cloudflare R2 backup completed", {
            backupId,
            databases: databases.length,
            collections: manifest.collections.length,
            bucket: config.bucket,
            manifestKey,
        });

        return { backupId, manifestKey, collections: manifest.collections.length };
    } finally {
        await rm(tempDir, { recursive: true, force: true });
        if (!client) s3Client.destroy();
    }
};

export {
    createR2Client,
    getBackupConfig,
    runCloudBackup,
};
