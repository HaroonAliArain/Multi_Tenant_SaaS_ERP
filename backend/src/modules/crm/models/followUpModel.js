import mongoose from "mongoose";

const followUpSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
    },
    dealId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Deal",
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["call", "meeting", "email", "whatsapp", "other"],
    },
    subject: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
    },
    scheduledAt: {
        type: Date,
        required: true,
    },
    status: {
        type: String,
        required: true,
        enum: ["pending", "completed", "cancelled"],
        default: "pending",
    },
    completedAt: {
        type: Date,
    },
    notes: {
        type: String,
        trim: true,
    },
}, { timestamps: true });

followUpSchema.index({ tenantId: 1, customerId: 1 });
followUpSchema.index({ tenantId: 1, dealId: 1 });
followUpSchema.index({ tenantId: 1, assignedTo: 1 });
followUpSchema.index({ tenantId: 1, scheduledAt: 1 });
followUpSchema.index({ tenantId: 1, status: 1 });

export { followUpSchema };