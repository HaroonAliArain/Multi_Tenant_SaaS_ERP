import "dotenv/config";

const env = {
    nodeEnv: process.env.NODE_ENV || "development",
    port: Number(process.env.PORT) || 5000,
    mongodbUri: process.env.MONGODB_URI,
    clientUrl: process.env.CLIENT_URL || "http://localhost:5173",

    jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
    mfaEncryptionKey: process.env.MFA_ENCRYPTION_KEY,

    redisUrl: process.env.REDIS_URL,

    // Gemini is the only AI provider for this project.
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",

    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    stripeCheckoutSuccessUrl: process.env.STRIPE_CHECKOUT_SUCCESS_URL,
    stripeCheckoutCancelUrl: process.env.STRIPE_CHECKOUT_CANCEL_URL,

    smtp: {
        host: process.env.SMTP_HOST?.trim(),
        port: Number(process.env.SMTP_PORT) || 587,
        user: process.env.SMTP_USER?.trim(),
        password: process.env.SMTP_PASSWORD?.trim(),
        fromEmail: process.env.SMTP_FROM_EMAIL?.trim(),
    },

    cloudinary: {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY,
        apiSecret: process.env.CLOUDINARY_API_SECRET,
    },

    logLevel: process.env.LOG_LEVEL || "info",

    // Optional shared secret for GET /ops/status (recommended in production).
    // When unset in development, /ops/status is open on loopback/private use.
    opsStatusToken: process.env.OPS_STATUS_TOKEN?.trim() || "",
};

const requiredEnvironmentVariables = [
    "MONGODB_URI",
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
];

for (const variable of requiredEnvironmentVariables) {
    if (!process.env[variable]) {
        throw new Error(`Missing required environment variable: ${variable}`);
    }
}

export default env;
