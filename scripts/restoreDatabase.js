import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(rootDir, "backend", "package.json"));
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: path.join(rootDir, "backend", ".env") });

const isLocalUri = (uri) => {
    const parsed = new URL(uri);
    return new Set(["localhost", "127.0.0.1", "[::1]"]).has(parsed.hostname);
};

const runRestore = async () => {
    const [backupId, targetDatabasePrefix] = process.argv.slice(2);
    const targetUri = process.env.RESTORE_TARGET_MONGODB_URI;

    if (!backupId || !targetDatabasePrefix || !targetUri) {
        throw new Error(
            "Usage: npm run restore -- <backup-id> <unique-target-prefix>; set RESTORE_TARGET_MONGODB_URI explicitly"
        );
    }

    const targetDatabase = decodeURIComponent(new URL(targetUri).pathname.replace(/^\/+/, ""));
    if (isLocalUri(targetUri)) {
        if (!targetDatabase.toLowerCase().includes("test") || !targetDatabasePrefix.toLowerCase().includes("test")) {
            throw new Error("Local restores require a test-only target database URI and a test-prefixed target name");
        }
    } else if (
        process.env.RESTORE_ALLOW_NONLOCAL !== "true"
        || process.env.RESTORE_CONFIRM_BACKUP_ID !== backupId
        || process.env.RESTORE_CONFIRM_TARGET_PREFIX !== targetDatabasePrefix
    ) {
        throw new Error(
            "Non-local restore requires RESTORE_ALLOW_NONLOCAL=true and exact backup/target confirmation values"
        );
    }

    const { restoreCloudBackup } = await import("../backend/src/core/services/cloudRestoreService.js");
    await mongoose.connect(targetUri);
    const result = await restoreCloudBackup({
        backupId,
        targetDatabasePrefix,
    });
    console.info("Encrypted R2 backup restored to new databases:", JSON.stringify(result, null, 2));
};

try {
    await runRestore();
} catch (error) {
    console.error("Encrypted R2 restore failed:", error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
