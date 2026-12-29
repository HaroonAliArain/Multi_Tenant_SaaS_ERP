import Redis from "ioredis";
import { Queue, Worker } from "bullmq";
import env from "./env.js";
import logger from "../core/utils/logger.js";

let redisClient = null;
let redisAvailable = false;

const isWorkerEnabled = () => process.env.ENABLE_BULLMQ_WORKERS === "true";
const isQueueEnabled = () => process.env.ENABLE_BULLMQ === "true" || process.env.ENABLE_BULLMQ_WORKERS === "true";

const getRedisConnectionOptions = () => {
    if (!env.redisUrl) {
        return null;
    }

    try {
        const parsed = new URL(env.redisUrl);
        return {
            host: parsed.hostname,
            port: Number(parsed.port) || 6379,
            password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
            username: parsed.username && parsed.username !== "default" ? decodeURIComponent(parsed.username) : undefined,
            tls: parsed.protocol === "rediss:" ? { rejectUnauthorized: false } : undefined,
            maxRetriesPerRequest: null,
            enableReadyCheck: false,
            connectTimeout: 5000,
            retryStrategy: (times) => Math.min(times * 1000, 30000),
        };
    } catch (error) {
        logger.warn("Invalid REDIS_URL format in environment", { error: error.message });
        return null;
    }
};

const getRedisClient = () => {
    if (redisClient) {
        return redisClient;
    }

    const options = getRedisConnectionOptions();
    if (!options) {
        return null;
    }

    try {
        redisClient = new Redis(options);

        redisClient.on("connect", () => {
            redisAvailable = true;
            logger.info("Redis client connected successfully");
        });

        redisClient.on("ready", () => {
            redisAvailable = true;
        });

        redisClient.on("error", (err) => {
            redisAvailable = false;
            logger.warn("Redis connection warning", { message: err.message });
        });

        redisClient.on("close", () => {
            redisAvailable = false;
        });

        return redisClient;
    } catch (error) {
        logger.warn("Could not initialize Redis client", { error: error.message });
        return null;
    }
};

const isRedisAvailable = () => redisAvailable;

const createFallbackQueue = (name) => ({
    name,
    add: async (jobName, data) => {
        logger.info(`Fallback queue [${name}] recorded job [${jobName}]`);
        return { id: `mock-${Date.now()}`, name: jobName, data, dataPayload: data };
    },
    waitUntilReady: async () => {},
    upsertJobScheduler: async () => {},
    close: async () => {},
});

const createQueue = (name) => {
    const options = getRedisConnectionOptions();
    if (!isQueueEnabled() || !options) {
        return createFallbackQueue(name);
    }

    try {
        return new Queue(name, {
            connection: options,
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: "exponential",
                    delay: 5000,
                },
                removeOnComplete: 100,
                removeOnFail: 500,
            },
        });
    } catch (error) {
        logger.warn(`Failed to create BullMQ queue for ${name}`, { error: error.message });
        return createFallbackQueue(name);
    }
};

const createWorker = (name, processor) => {
    const options = getRedisConnectionOptions();
    if (!isWorkerEnabled()) {
        return {
            name,
            close: async () => {},
        };
    }

    if (!options) {
        throw new Error(`Cannot start BullMQ worker [${name}] without a valid REDIS_URL`);
    }

    try {
        const worker = new Worker(name, processor, {
            connection: options,
            concurrency: 5,
        });

        worker.on("completed", (job) => {
            logger.info(`Worker [${name}] completed job [${job.id}]`);
        });

        worker.on("failed", (job, err) => {
            logger.error(`Worker [${name}] failed job [${job?.id}]: ${err.message}`);
        });

        worker.on("error", (err) => {
            logger.error(`Worker [${name}] error: ${err.message}`);
        });

        return worker;
    } catch (error) {
        logger.error(`Failed to create BullMQ worker for ${name}`, { error: error.message });
        throw error;
    }
};

export {
    getRedisClient,
    getRedisConnectionOptions,
    isRedisAvailable,
    isQueueEnabled,
    isWorkerEnabled,
    createQueue,
    createWorker,
};
export default getRedisClient;
