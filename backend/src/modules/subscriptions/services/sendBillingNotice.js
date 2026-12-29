import { userSchema } from "../../users/models/userModel.js";
import createNotification from "../../notifications/services/createNotificationService.js";
import { isMailerConfigured } from "../../../config/mailer.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import logger from "../../../core/utils/logger.js";
import { enqueueNotificationEmails } from "../../../jobs/queueProducers.js";

const sendBillingNotice = async ({
    tenantId,
    tenantConnection,
    title,
    message,
    notificationType = "system",
    loggerInstance = logger,
    notificationService = createNotification,
    mailerConfigured = isMailerConfigured,
    enqueueEmails = enqueueNotificationEmails,
}) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const owners = await User.find({
        tenantId,
        role: "company_owner",
        isActive: true,
    }).select("_id email firstName");

    if (owners.length === 0) {
        loggerInstance.error("Billing notice has no active company owner recipient", {
            tenantId,
            title,
        });
        return { notified: 0, emailed: 0 };
    }

    const emails = [];
    for (const owner of owners) {
        try {
            await notificationService({
                tenantId,
                tenantConnection,
                userId: owner._id,
                title,
                message,
                type: notificationType,
            });
        } catch (error) {
            loggerInstance.error("Failed to create billing in-app notification", {
                tenantId,
                recipientId: owner._id.toString(),
                error: error.message,
            });
        }

        if (!mailerConfigured()) {
            loggerInstance.warn("Billing email was not sent because SMTP is not configured", {
                tenantId,
                recipientId: owner._id.toString(),
                title,
            });
            continue;
        }

        emails.push({
            to: owner.email,
            subject: title,
            text: `${owner.firstName ? `Hello ${owner.firstName},\n\n` : ""}${message}`,
        });
    }

    let emailed = 0;
    if (emails.length > 0) {
        try {
            const outcome = await enqueueEmails({ emails });
            emailed = outcome?.result?.sent ?? emails.length;
        } catch (error) {
            loggerInstance.error("Failed to queue billing emails", {
                tenantId,
                error: error.message,
            });
        }
    }

    return { notified: owners.length, emailed };
};

export default sendBillingNotice;
