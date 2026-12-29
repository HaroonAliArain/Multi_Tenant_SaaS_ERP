import mongoose from "mongoose";

const jobOpeningSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
        required: true,
    },
    designationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Designation",
        required: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    requirements: {
        type: String,
        required: true,
        trim: true,
    },
    employmentType: {
        type: String,
        required: true,
        enum: ["full_time", "part_time", "contract", "internship", "temporary"],
    },
    location: {
        type: String,
        required: true,
        trim: true,
    },
    salaryMin: {
        type: Number,
        min: 0,
    },
    salaryMax: {
        type: Number,
        min: 0,
    },
    vacancies: {
        type: Number,
        required: true,
        min: 1,
    },
    status: {
        type: String,
        required: true,
        enum: ["draft", "open", "paused", "closed"],
        default: "draft",
    },
    applicationDeadline: {
        type: Date,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, { timestamps: true });

jobOpeningSchema.index({ tenantId: 1, status: 1 });
jobOpeningSchema.index({ tenantId: 1, departmentId: 1 });
jobOpeningSchema.index({ tenantId: 1, designationId: 1 });
jobOpeningSchema.index({ tenantId: 1, applicationDeadline: 1 });
jobOpeningSchema.index({ tenantId: 1, createdAt: -1 });

export { jobOpeningSchema };