import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import { test } from "node:test";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { ObjectId } from "bson";
import mongoose from "mongoose";

import { runCloudBackup } from "../../src/core/services/cloudBackupService.js";
import { restoreCloudBackup } from "../../src/core/services/cloudRestoreService.js";

const testMongoUri = process.env.MONGODB_TEST_URI;

test("encrypted R2 backup restores BSON documents to isolated local test databases", {
    skip: !testMongoUri && "Set MONGODB_TEST_URI to a local test-only MongoDB database",
}, async () => {
    const parsedBaseUri = new URL(testMongoUri);
    const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
    assert.ok(localHosts.has(parsedBaseUri.hostname), "MONGODB_TEST_URI must use a local MongoDB host");
    assert.match(parsedBaseUri.pathname, /test/i, "MONGODB_TEST_URI database name must include 'test'");

    const suffix = randomBytes(6).toString("hex");
    const platformDatabase = `erp_backup_test_${suffix}`;
    const tenantDatabase = `tenant_backup_test_${suffix}`;
    const targetPrefix = `erp_restore_test_${suffix}`;
    const sourceUri = new URL(testMongoUri);
    sourceUri.pathname = `/${platformDatabase}`;
    const connection = await mongoose.createConnection(sourceUri.toString()).asPromise();
    const tenantConnection = connection.useDb(tenantDatabase, { useCache: true });
    const objects = new Map();
    const fakeS3Client = {
        async send(command) {
            const { Bucket, Key, Body } = command.input;
            assert.equal(Bucket, "local-test-bucket");

            if (command instanceof PutObjectCommand) {
                const chunks = [];
                for await (const chunk of Body) chunks.push(chunk);
                objects.set(Key, Buffer.concat(chunks));
                return {};
            }

            if (command instanceof GetObjectCommand) {
                const object = objects.get(Key);
                if (!object) throw new Error(`Missing test object: ${Key}`);
                return { Body: Readable.from([object]) };
            }

            throw new Error("Unexpected S3 command in isolated backup test");
        },
    };
    const environment = {
        R2_ACCOUNT_ID: "local-test-account",
        R2_ACCESS_KEY_ID: "local-test-access-key",
        R2_SECRET_ACCESS_KEY: "local-test-secret-key",
        R2_BUCKET_NAME: "local-test-bucket",
        R2_BACKUP_PREFIX: "test-backups",
        BACKUP_ENCRYPTION_KEY: "a".repeat(64),
    };

    try {
        await connection.db.collection("tenants").insertOne({
            tenantId: `tenant_${suffix}`,
            companyName: "Backup Test",
            slug: `backup-test-${suffix}`,
            databaseName: tenantDatabase,
        });

        const employeeId = new ObjectId();
        const joinedAt = new Date("2025-03-04T05:06:07.000Z");
        const employeeCollection = tenantConnection.db.collection("employees");
        await employeeCollection.insertOne({
            _id: employeeId,
            tenantId: `tenant_${suffix}`,
            email: `backup-${suffix}@example.test`,
            joinedAt,
        });
        await employeeCollection.createIndex({ email: 1 }, { unique: true });

        const backupDate = new Date("2026-01-02T03:04:05.000Z");
        const backup = await runCloudBackup({
            connection,
            client: fakeS3Client,
            environment,
            now: backupDate,
        });
        const restore = await restoreCloudBackup({
            backupId: backup.backupId,
            targetDatabasePrefix: targetPrefix,
            connection,
            client: fakeS3Client,
            environment,
        });

        const restoredPlatformName = restore.databaseMap[platformDatabase];
        const restoredTenantName = restore.databaseMap[tenantDatabase];
        const restoredTenant = await connection.useDb(restoredPlatformName)
            .db.collection("tenants")
            .findOne({ tenantId: `tenant_${suffix}` });
        const restoredEmployeeCollection = connection.useDb(restoredTenantName)
            .db.collection("employees");
        const restoredEmployee = await restoredEmployeeCollection.findOne({ _id: employeeId });

        assert.equal(restoredTenant.databaseName, restoredTenantName);
        assert.equal(restoredEmployee._id.toString(), employeeId.toString());
        assert.equal(restoredEmployee.joinedAt.toISOString(), joinedAt.toISOString());
        assert.equal(
            (await restoredEmployeeCollection.indexes()).some((index) => index.name === "email_1" && index.unique),
            true
        );
    } finally {
        for (const name of [platformDatabase, tenantDatabase]) {
            await connection.useDb(name).dropDatabase();
        }
        for (let index = 1; index <= 2; index += 1) {
            await connection.useDb(`${targetPrefix}_${index}`).dropDatabase();
        }
        await connection.close();
        objects.clear();
    }
});
