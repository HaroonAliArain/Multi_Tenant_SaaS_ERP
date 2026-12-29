import dotenv from "dotenv";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

let logger;
let timer;
let backupInProgress;
let stopping = false;

const getNextRun = (now, hour) => {
    const next = new Date(now);
    next.setUTCHours(hour, 0, 0, 0);
    if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
    return next;
};

const shutdown = async (signal) => {
    if (stopping) return;
    stopping = true;
    clearTimeout(timer);
    logger.info("Backup scheduler shutdown requested", { signal });

    try {
        if (backupInProgress) await backupInProgress;
        await mongoose.disconnect();
        logger.info("Backup scheduler shutdown completed");
    } catch (error) {
        logger.error("Backup scheduler shutdown failed", { error: error.message });
        process.exitCode = 1;
    }
};

const startScheduler = async () => {
    const hour = Number(process.env.BACKUP_SCHEDULE_UTC_HOUR || 2);
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
        throw new Error("BACKUP_SCHEDULE_UTC_HOUR must be an integer from 0 to 23");
    }

    const [{ default: env }, { default: connectDB }, backupService, loggerModule] = await Promise.all([
        import("./config/env.js"),
        import("./config/db.js"),
        import("./core/services/cloudBackupService.js"),
        import("./core/utils/logger.js"),
    ]);
    logger = loggerModule.default;
    backupService.getBackupConfig();
    await connectDB();

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));

    const scheduleNext = () => {
        if (stopping) return;

        const nextRun = getNextRun(new Date(), hour);
        logger.info("Next encrypted R2 backup scheduled", {
            runAt: nextRun.toISOString(),
            databaseHost: new URL(env.mongodbUri).hostname,
        });

        timer = setTimeout(() => {
            backupInProgress = backupService.runCloudBackup()
                .catch((error) => {
                    logger.error("Scheduled encrypted R2 backup failed", {
                        error: error.message,
                    });
                })
                .finally(() => {
                    backupInProgress = null;
                    scheduleNext();
                });
        }, nextRun.getTime() - Date.now());
    };

    scheduleNext();
};

startScheduler().catch((error) => {
    console.error("Backup scheduler startup failed:", error.message);
    process.exitCode = 1;
});

export { getNextRun };
