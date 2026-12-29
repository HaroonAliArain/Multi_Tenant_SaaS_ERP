import mongoose from "mongoose";

const invoiceLineSchema = new mongoose.Schema({
    description: { type: String, required: true, trim: true, maxlength: 200 },
    quantity: { type: Number, required: true, min: 0.01 },
    unitPrice: { type: Number, required: true, min: 0 },
}, { _id: false });

const invoiceAttachmentSchema = new mongoose.Schema({
    publicId: { type: String, trim: true },
    originalName: { type: String, trim: true },
    format: { type: String, trim: true },
    url: { type: String, trim: true },
    size: { type: Number, min: 0, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
    tenantId: { type: String, required: true, index: true, trim: true },
    invoiceNumber: { type: String, required: true, trim: true, maxlength: 50 },
    customerName: { type: String, required: true, trim: true, maxlength: 150 },
    customerEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    items: { type: [invoiceLineSchema], required: true, validate: (items) => items.length > 0 },
    currency: { type: String, required: true, trim: true, uppercase: true, default: "PKR", maxlength: 3 },
    subtotal: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    issueDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ["draft", "sent", "paid", "overdue", "cancelled"], default: "draft", index: true },
    sentAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000 },
    attachment: { type: invoiceAttachmentSchema, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
}, { timestamps: true });

invoiceSchema.index({ tenantId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ tenantId: 1, issueDate: -1 });

export { invoiceSchema };
