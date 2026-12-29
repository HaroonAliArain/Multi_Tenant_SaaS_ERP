import mongoose from "mongoose";

const relatedEntitySchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["payroll", "project", "customer", "invoice", "other"],
    },
    id: {
        type: mongoose.Schema.Types.ObjectId,
    },
}, { _id: false });

const financeTransactionSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["income", "expense"],
    },
    category: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
    },
    amount: {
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
    transactionDate: {
        type: Date,
        required: true,
    },
    paymentMethod: {
        type: String,
        required: true,
        enum: ["cash", "bank_transfer", "card", "cheque", "other"],
    },
    reference: {
        type: String,
        trim: true,
    },
    status: {
        type: String,
        required: true,
        enum: ["pending", "completed", "cancelled"],
        default: "completed",
    },
    account: {
        type: String,
        trim: true,
    },
    relatedEntity: {
        type: relatedEntitySchema,
    },
    notes: {
        type: String,
        trim: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "User",
    },
}, { timestamps: true });

financeTransactionSchema.index({ tenantId: 1, type: 1 });
financeTransactionSchema.index({ tenantId: 1, category: 1 });
financeTransactionSchema.index({ tenantId: 1, transactionDate: -1 });
financeTransactionSchema.index({ tenantId: 1, status: 1 });
financeTransactionSchema.index({ tenantId: 1, createdBy: 1 });

export { financeTransactionSchema };