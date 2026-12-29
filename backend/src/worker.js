import mongoose from "mongoose";

import connectDB from "./config/db.js";
import env from "./config/env.js";
import { getRedisConnectionOptions } from "./config/redis.js";
import { closeAllTenantConnections } from "./config/tenantDb.js";
import logger from "./core/utils/logger.js";

const queues = [];
const workers = [];
let shuttingDown = false;
let databaseConnected = false;

const closeResources = async () => {
    const results = await Promise.allSettled([
        ...workers.map((worker) => worker.close()),
        ...queues.map((queue) => queue.close()),
    ]);

    for (const result of results) {
        if (result.status === "rejected") {
            logger.error("Failed to close a background worker resource", {
                error: result.reason?.message || result.reason,
            });
        }
    }

    await closeAllTenantConnections();
    if (databaseConnected) {
        await mongoose.disconnect();
        databaseConnected = false;
    }
};

const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Background worker shutdown requested", { signal });
    try {
        await closeResources();
        logger.info("Background worker shutdown completed");
    } catch (error) {
        logger.error("Background worker shutdown failed", { error: error.message });
        process.exitCode = 1;
    }
};

const startWorker = async () => {
    if (process.env.ENABLE_BULLMQ_WORKERS !== "true") {
        throw new Error("ENABLE_BULLMQ_WORKERS=true is required to start the worker service");
    }
    if (!env.redisUrl || !getRedisConnectionOptions()) {
        throw new Error("A valid REDIS_URL is required to start the worker service");
    }

    await connectDB();
    databaseConnected = true;

    const importResults = await Promise.allSettled([
        import("./jobs/aiAnalyticsJob.js"),
        import("./jobs/notificationsJob.js"),
        import("./jobs/payrollJob.js"),
        import("./jobs/subscriptionJob.js"),
    ]);
    const jobModules = importResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);
    for (const module of jobModules) {
        const queue = module.aiAnalyticsQueue
            || module.notificationsQueue
            || module.payrollQueue
            || module.subscriptionQueue;
        const worker = module.aiAnalyticsWorker
            || module.notificationsWorker
            || module.payrollWorker
            || module.subscriptionWorker;
        if (queue) queues.push(queue);
        if (worker) workers.push(worker);
    }

    const failedImport = importResults.find((result) => result.status === "rejected");
    if (failedImport) throw failedImport.reason;
    const subscriptionModule = jobModules.find((module) => module.subscriptionQueue);
    if (!subscriptionModule) throw new Error("Subscription reconciliation queue was not registered");

    await Promise.all([
        ...queues.map((queue) => queue.waitUntilReady()),
        ...workers.map((worker) => worker.waitUntilReady()),
    ]);

    await subscriptionModule.subscriptionQueue.upsertJobScheduler(
        "subscription-reconciliation-hourly",
        { every: 60 * 60 * 1000 },
        { name: "reconcile-subscriptions", data: {} }
    );

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));

    logger.info("BullMQ worker service is ready", {
        queues: queues.map((queue) => queue.name),
    });
};

startWorker().catch(async (error) => {
    logger.error("Background worker startup failed", { error: error.message });
    await closeResources();
    process.exitCode = 1;
});
