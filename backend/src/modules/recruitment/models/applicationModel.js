import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    candidateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Candidate",
        required: true,
    },
    jobOpeningId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "JobOpening",
        required: true,
    },
    coverLetter: {
        type: String,
        trim: true,
    },
    appliedAt: {
        type: Date,
        default: Date.now,
    },
    status: {
        type: String,
        required: true,
        enum: ["applied", "screening", "shortlisted", "interview", "selected", "rejected", "withdrawn"],
        default: "applied",
    },
    rejectionReason: {
        type: String,
        trim: true,
    },
    notes: {
        type: String,
        trim: true,
    },
}, { timestamps: true });

applicationSchema.index(
    { tenantId: 1, candidateId: 1, jobOpeningId: 1 },
    { unique: true }
);

applicationSchema.index({ tenantId: 1, candidateId: 1 });
applicationSchema.index({ tenantId: 1, jobOpeningId: 1 });
applicationSchema.index({ tenantId: 1, status: 1 });
applicationSchema.index({ tenantId: 1, appliedAt: -1 });

export { applicationSchema };