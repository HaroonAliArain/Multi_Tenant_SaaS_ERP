import mongoose from "mongoose";

const invitationSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    role: {
        type: String,
        required: true,
        enum: ["hr_manager", "project_manager", "employee"],
        default: "employee",
    },
    departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
        default: null,
    },
    designationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Designation",
        default: null,
    },
    tokenHash: {
        type: String,
        required: true,
        index: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        index: true,
    },
    status: {
        type: String,
        enum: ["pending", "accepted", "expired", "cancelled"],
        default: "pending",
        index: true,
    },
    invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
}, { timestamps: true });

invitationSchema.index({ tenantId: 1, email: 1, status: 1 });

export { invitationSchema };
