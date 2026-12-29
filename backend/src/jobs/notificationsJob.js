import { getMailer, isMailerConfigured } from "../config/mailer.js";
import env from "../config/env.js";
import logger from "../core/utils/logger.js";
import { createQueue, createWorker } from "../config/redis.js";

const QUEUE_NAME = "notifications-batch";

const sendBatchEmail = async ({ emails = [] }) => {
    if (!isMailerConfigured()) {
        logger.warn("Batch email processing skipped because SMTP is not configured");
        return { sent: 0, skipped: emails.length };
    }

    const mailer = getMailer();
    let sent = 0;
    let failed = 0;

    for (const item of emails) {
        try {
            await mailer.sendMail({
                from: env.smtp.fromEmail,
                to: item.to,
                subject: item.subject,
                text: item.text,
                html: item.html || `<p>${item.text}</p>`,
            });
            sent += 1;
        } catch (error) {
            failed += 1;
            logger.error("Failed to send batched notification email", {
                to: item.to,
                subject: item.subject,
                error: error.message,
            });
        }
    }

    return { sent, failed };
};

const runNotificationsJob = async (jobData = {}) => {
    logger.info("Executing notifications batch job", { jobData });

    if (jobData.emails && Array.isArray(jobData.emails)) {
        return sendBatchEmail({ emails: jobData.emails });
    }

    return { status: "processed", timestamp: new Date().toISOString() };
};

const notificationsQueue = createQueue(QUEUE_NAME);

const notificationsWorker = createWorker(QUEUE_NAME, async (job) => {
    logger.info(`Starting notifications job execution [${job.id}]`, job.data);
    return runNotificationsJob(job.data);
});

export {
    runNotificationsJob,
    sendBatchEmail,
    notificationsQueue,
    notificationsWorker,
};
export default runNotificationsJob;
