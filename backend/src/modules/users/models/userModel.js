import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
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
        lowercase: true,
        trim: true,
        maxlength: 255,
    },
    passwordHash: {
        type: String,
        required: true,
        select: false,
    },
    role: {
        type: String,
        required: true,
        enum: [
            "super_admin",
            "company_owner",
            "hr_manager",
            "project_manager",
            "employee",
        ],
        default: "employee",
    },
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        default: null,
    },
    profilePhoto: {
        type: String,
        trim: true,
        default: "",
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    lastLogin: {
        type: Date,
        default: null,
    },
    passwordResetToken: {
        type: String,
        default: null,
        select: false,
    },
    passwordResetExpiry: {
        type: Date,
        default: null,
        select: false,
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
}, { timestamps: true }
);

// Email must be unique inside a tenant.
userSchema.index(
    { tenantId: 1, email: 1 },
    { unique: true }
);

export { userSchema };
