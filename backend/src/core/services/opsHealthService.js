import mongoose from "mongoose";
import { Queue } from "bullmq";
import {
    getRedisClient,
    getRedisConnectionOptions,
    isQueueEnabled,
    isRedisAvailable,
    isWorkerEnabled,
} from "../../config/redis.js";

export const OPS_QUEUE_NAMES = [
    "payroll-processing",
    "notifications-batch",
    "ai-analytics-aggregation",
    "subscription-reconciliation",
];

const mongoStatus = () => {
    const readyState = mongoose.connection.readyState;
    return {
        ok: readyState === 1,
        readyState,
        label: readyState === 1 ? "up" : "down",
    };
};

const redisStatus = async () => {
    if (!isQueueEnabled()) {
        return { ok: true, label: "disabled", enabled: false };
    }

    const options = getRedisConnectionOptions();
    if (!options) {
        return { ok: false, label: "misconfigured", enabled: true };
    }

    const client = getRedisClient();
    if (!client) {
        return { ok: false, label: "unavailable", enabled: true };
    }

    try {
        const pong = await Promise.race([
            client.ping(),
            new Promise((_, reject) => {
                setTimeout(() => reject(new Error("Redis ping timeout")), 2500);
            }),
        ]);
        const ok = String(pong).toUpperCase() === "PONG" || isRedisAvailable();
        return {
            ok,
            label: ok ? "up" : "down",
            enabled: true,
        };
    } catch (error) {
        return {
            ok: false,
            label: "down",
            enabled: true,
            error: error.message,
        };
    }
};

const queueStatus = async () => {
    if (!isQueueEnabled()) {
        return {
            enabled: false,
            queues: Object.fromEntries(
                OPS_QUEUE_NAMES.map((name) => [name, { enabled: false }])
            ),
        };
    }

    const options = getRedisConnectionOptions();
    if (!options) {
        return {
            enabled: true,
            ok: false,
            error: "REDIS_URL missing or invalid",
            queues: {},
        };
    }

    const queues = {};
    let failedTotal = 0;
    let waitingTotal = 0;

    await Promise.all(
        OPS_QUEUE_NAMES.map(async (name) => {
            const queue = new Queue(name, { connection: options });
            try {
                const counts = await queue.getJobCounts(
                    "waiting",
                    "active",
                    "completed",
                    "failed",
                    "delayed",
                    "paused"
                );
                failedTotal += counts.failed || 0;
                waitingTotal += counts.waiting || 0;
                queues[name] = { enabled: true, counts };
            } catch (error) {
                queues[name] = { enabled: true, error: error.message };
            } finally {
                await queue.close().catch(() => {});
            }
        })
    );

    return {
        enabled: true,
        ok: true,
        failedTotal,
        waitingTotal,
        queues,
    };
};

/**
 * Full ops snapshot for monitoring scripts and /ops/status.
 */
export const getOpsStatus = async () => {
    const mongo = mongoStatus();
    const redis = await redisStatus();
    const queues = await queueStatus();

    const ready = mongo.ok && (!redis.enabled || redis.ok);
    const degraded = Boolean(ready && queues.enabled && (queues.failedTotal || 0) > 0);

    return {
        ready,
        degraded,
        checkedAt: new Date().toISOString(),
        environment: process.env.NODE_ENV || "development",
        workers: {
            expected: isWorkerEnabled(),
            note: isWorkerEnabled()
                ? "This process has BullMQ workers enabled"
                : "Workers run in the dedicated worker service (ENABLE_BULLMQ_WORKERS=true)",
        },
        mongo,
        redis,
        queues,
    };
};

/**
 * Readiness used by Docker/K8s probes.
 * Mongo is required. Redis is required only when queues are enabled.
 */
export const getReadiness = async () => {
    const status = await getOpsStatus();
    return {
        ready: status.ready,
        message: status.ready
            ? (status.degraded
                ? "Application is ready with queue backlog/failures"
                : "Application is ready")
            : "Application is not ready",
        mongo: status.mongo.label,
        redis: status.redis.label,
        degraded: status.degraded,
    };
};
