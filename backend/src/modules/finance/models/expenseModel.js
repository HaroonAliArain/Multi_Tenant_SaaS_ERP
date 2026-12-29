import mongoose from "mongoose";

const receiptSchema = new mongoose.Schema({
    publicId: { type: String, trim: true },
    originalName: { type: String, trim: true },
    format: { type: String, trim: true },
    url: { type: String, trim: true },
    size: { type: Number, min: 0, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
}, { _id: false });

const expenseSchema = new mongoose.Schema({
    tenantId: { type: String, required: true, index: true, trim: true },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, required: true, trim: true, uppercase: true, default: "PKR", maxlength: 3 },
    expenseDate: { type: Date, required: true },
    paymentMethod: { type: String, enum: ["cash", "bank_transfer", "card", "cheque", "other"], required: true },
    reference: { type: String, trim: true, maxlength: 100 },
    status: { type: String, enum: ["pending", "paid", "cancelled"], default: "paid" },
    notes: { type: String, trim: true, maxlength: 2000 },
    receipt: { type: receiptSchema, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
}, { timestamps: true });

expenseSchema.index({ tenantId: 1, expenseDate: -1 });
expenseSchema.index({ tenantId: 1, status: 1 });

export { expenseSchema };
