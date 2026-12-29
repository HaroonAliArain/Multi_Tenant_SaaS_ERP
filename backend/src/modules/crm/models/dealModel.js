import mongoose from "mongoose";

const dealSchema = new mongoose.Schema({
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
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Customer",
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    value: {
        type: Number,
        required: true,
        min: 0,
    },
    currency: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
        default: "PKR",
    },
    stage: {
        type: String,
        required: true,
        enum: ["new", "contacted", "proposal", "negotiation", "won", "lost"],
        default: "new",
    },
    expectedCloseDate: {
        type: Date,
    },
    probability: {
        type: Number,
        min: 0,
        max: 100,
        default: 0,
    },
    notes: {
        type: String,
        trim: true,
    },
}, { timestamps: true });

dealSchema.index({ tenantId: 1, customerId: 1 });
dealSchema.index({ tenantId: 1, stage: 1 });
dealSchema.index({ tenantId: 1, assignedTo: 1 });
dealSchema.index({ tenantId: 1, expectedCloseDate: 1 });

export { dealSchema };