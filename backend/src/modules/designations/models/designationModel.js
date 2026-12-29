import mongoose from "mongoose";

const designationSchema = new mongoose.Schema({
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
        maxlength: 100,
    },
    departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
        required: true,
    },
    level: {
        type: Number,
        required: true,
        min: 1,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true }
);

// A designation title should be unique within a tenant.
designationSchema.index(
    { tenantId: 1, title: 1 },
    { unique: true }
);

// Useful for department-based queries.
designationSchema.index({ tenantId: 1, departmentId: 1 });

export { designationSchema };