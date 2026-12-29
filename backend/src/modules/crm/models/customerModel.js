import mongoose from "mongoose";

const customerSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    name: {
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
    company: {
        type: String,
        trim: true,
    },
    address: {
        type: String,
        trim: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["lead", "customer", "prospect"],
        default: "customer",
    },
    status: {
        type: String,
        required: true,
        enum: ["active", "inactive"],
        default: "active",
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    tags: {
        type: [String],
        default: [],
    },
    notes: {
        type: String,
        trim: true,
    },
}, { timestamps: true });

customerSchema.index({ tenantId: 1, email: 1 });
customerSchema.index({ tenantId: 1, status: 1 });
customerSchema.index({ tenantId: 1, type: 1 });
customerSchema.index({ tenantId: 1, assignedTo: 1 });

export { customerSchema };