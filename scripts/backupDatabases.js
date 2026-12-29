import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(rootDir, "backend", "package.json"));
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: path.join(rootDir, "backend", ".env") });

try {
    const [{ default: connectDB }, { runCloudBackup }] = await Promise.all([
        import("../backend/src/config/db.js"),
        import("../backend/src/core/services/cloudBackupService.js"),
    ]);

    await connectDB();
    await runCloudBackup();
} catch (error) {
    console.error("Encrypted R2 backup failed:", error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
