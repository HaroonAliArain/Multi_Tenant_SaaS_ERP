import { getRedisConnectionOptions, isQueueEnabled } from "../config/redis.js";
import logger from "../core/utils/logger.js";
import { payrollQueue, runPayrollJob } from "./payrollJob.js";
import { notificationsQueue, runNotificationsJob } from "./notificationsJob.js";
import { aiAnalyticsQueue, runAiAnalyticsJob } from "./aiAnalyticsJob.js";

const canUseBullmq = () => Boolean(isQueueEnabled() && getRedisConnectionOptions());

const enqueueOrRun = async ({
    queue,
    jobName,
    data,
    runInline,
    logLabel,
}) => {
    if (!canUseBullmq()) {
        logger.info(`${logLabel} running inline (BullMQ disabled or Redis unavailable)`);
        const result = await runInline(data);
        return { queued: false, mode: "inline", result };
    }

    const job = await queue.add(jobName, data);
    logger.info(`${logLabel} enqueued`, { jobId: job.id, jobName });
    return { queued: true, mode: "queue", jobId: job.id };
};

const enqueuePayrollRun = async (data = {}) => enqueueOrRun({
    queue: payrollQueue,
    jobName: "run-payroll",
    data,
    runInline: runPayrollJob,
    logLabel: "Payroll job",
});

const enqueueNotificationEmails = async (data = {}) => enqueueOrRun({
    queue: notificationsQueue,
    jobName: "send-batch-emails",
    data,
    runInline: runNotificationsJob,
    logLabel: "Notifications job",
});

const enqueueAiAnalytics = async (data = {}) => enqueueOrRun({
    queue: aiAnalyticsQueue,
    jobName: "aggregate-ai-analytics",
    data,
    runInline: runAiAnalyticsJob,
    logLabel: "AI analytics job",
});

export {
    canUseBullmq,
    enqueuePayrollRun,
    enqueueNotificationEmails,
    enqueueAiAnalytics,
};
export default {
    enqueuePayrollRun,
    enqueueNotificationEmails,
    enqueueAiAnalytics,
};
