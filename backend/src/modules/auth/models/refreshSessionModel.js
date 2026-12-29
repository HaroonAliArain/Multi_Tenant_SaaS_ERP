import mongoose from "mongoose";

const refreshSessionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    tenantId: {
        type: String,
        required: true,
        index: true,
    },
    tokenHash: {
        type: String,
        required: true,
        unique: true,
    },
    expiresAt: {
        type: Date,
        required: true,
    },
    revokedAt: {
        type: Date,
        default: null,
    },
    lastUsedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true }
);

// Automatically remove expired refresh sessions.
refreshSessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

export { refreshSessionSchema };