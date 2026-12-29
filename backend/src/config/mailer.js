import nodemailer from "nodemailer";

import env from "./env.js";
import AppError from "../core/errors/appError.js";
import logger from "../core/utils/logger.js";

let transport;

const isMailerConfigured = () => Boolean(
    env.smtp.host
    && env.smtp.user
    && env.smtp.password
    && env.smtp.fromEmail
);

const isDummyOrTestEmail = (email) => {
    if (!email || typeof email !== "string") return true;
    const lower = email.toLowerCase().trim();
    const testDomains = [
        "example.com",
        "example.org",
        "example.net",
        "test.com",
        "dummy.com",
        "sample.com",
        "xyz.com",
        "localhost",
        "local",
        "invalid",
        "mailinator.com",
        "tempmail.com",
    ];
    if (testDomains.some((domain) => lower.endsWith(`@${domain}`) || lower.endsWith(`.${domain}`))) {
        return true;
    }
    const [localPart] = lower.split("@");
    if (localPart && (localPart.startsWith("test") || localPart.startsWith("dummy") || localPart === "someone" || localPart === "user")) {
        return true;
    }
    return false;
};

const getMailer = () => {
    if (!isMailerConfigured()) {
        throw new AppError(
            "SMTP email delivery is not configured",
            503,
            "EMAIL_NOT_CONFIGURED"
        );
    }

    if (!transport) {
        const rawTransport = nodemailer.createTransport({
            host: env.smtp.host,
            port: env.smtp.port,
            secure: env.smtp.port === 465,
            auth: {
                user: env.smtp.user,
                pass: env.smtp.password,
            },
        });

        transport = {
            sendMail: async (mailOptions) => {
                const recipients = Array.isArray(mailOptions.to)
                    ? mailOptions.to
                    : [mailOptions.to];

                const realRecipients = recipients.filter((r) => !isDummyOrTestEmail(r));

                if (realRecipients.length === 0) {
                    logger.info("Simulated email dispatch for test/sample recipient (SMTP skipped to avoid bounces)", {
                        to: mailOptions.to,
                        subject: mailOptions.subject,
                    });
                    return {
                        messageId: `simulated-${Date.now()}`,
                        accepted: recipients,
                        rejected: [],
                    };
                }

                return rawTransport.sendMail({
                    ...mailOptions,
                    to: realRecipients.length === 1 ? realRecipients[0] : realRecipients,
                });
            },
        };
    }

    return transport;
};

export { getMailer, isMailerConfigured };
