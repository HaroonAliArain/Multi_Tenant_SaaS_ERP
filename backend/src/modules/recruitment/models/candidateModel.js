import mongoose from "mongoose";

const candidateSchema = new mongoose.Schema({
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
    },
    lastName: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
    },
    phone: {
        type: String,
        trim: true,
    },
    address: {
        type: String,
        trim: true,
    },
    resumeUrl: {
        type: String,
        trim: true,
    },
    resumeMetadata: {
        publicId: { type: String, trim: true },
        originalName: { type: String, trim: true },
        format: { type: String, trim: true },
        size: { type: Number, min: 0, default: 0 },
        uploadedAt: { type: Date },
    },
    skills: {
        type: [String],
        default: [],
    },
    experienceYears: {
        type: Number,
        min: 0,
        default: 0,
    },
    education: {
        type: String,
        trim: true,
    },
    source: {
        type: String,
        enum: ["website", "linkedin", "referral", "job_portal", "walk_in", "other"],
        default: "other",
    },
    notes: {
        type: String,
        trim: true,
    },
    status: {
        type: String,
        enum: ["active", "hired", "rejected"],
        default: "active",
    },
}, { timestamps: true });

candidateSchema.index({ tenantId: 1, email: 1 });
candidateSchema.index({ tenantId: 1, status: 1 });
candidateSchema.index({ tenantId: 1, source: 1 });
candidateSchema.index({ tenantId: 1, createdAt: -1 });

export { candidateSchema };
