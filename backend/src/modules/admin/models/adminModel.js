import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50,
    },
    lastName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
        lowercase: true,
    },
    passwordHash: {
        type: String,
        required: true,
        select: false,
    },
    role: {
        type: String,
        enum: ["super_admin"],
        default: "super_admin",
        required: true,
    },
    isActive: {
        type: Boolean,
        default: true,
        index: true,
    },
    lastLogin: {
        type: Date,
        default: null,
    },
    mfaEnabled: {
        type: Boolean,
        default: false,
    },
    mfaSecretEncrypted: {
        type: String,
        default: null,
        select: false,
    },
    mfaEnrollmentExpiresAt: {
        type: Date,
        default: null,
        select: false,
    },
    mfaRecoveryCodeHashes: {
        type: [String],
        default: [],
        select: false,
    },
    lastMfaCounter: {
        type: Number,
        default: -1,
        select: false,
    },
}, { timestamps: true });

const Admin = mongoose.model("Admin", adminSchema);

export default Admin;