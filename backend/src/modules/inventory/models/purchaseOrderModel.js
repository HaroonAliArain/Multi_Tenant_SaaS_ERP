import mongoose from "mongoose";

const purchaseOrderAttachmentSchema = new mongoose.Schema({
    publicId: {
        type: String,
        required: true,
        trim: true,
    },
    originalName: {
        type: String,
        required: true,
        trim: true,
    },
    format: {
        type: String,
        trim: true,
    },
    url: {
        type: String,
        trim: true,
    },
    size: {
        type: Number,
        min: 0,
        default: 0,
    },
    uploadedAt: {
        type: Date,
        default: Date.now,
    },
}, { _id: true });

const purchaseOrderSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    supplierId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Supplier",
        required: true,
    },
    warehouseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Warehouse",
        required: true,
    },
    orderNumber: {
        type: String,
        required: true,
        trim: true,
    },
    orderDate: {
        type: Date,
        required: true,
        default: Date.now,
    },
    expectedDate: {
        type: Date,
    },
    status: {
        type: String,
        required: true,
        enum: ["draft", "pending", "approved", "received", "cancelled"],
        default: "draft",
    },
    subtotal: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
    },
    tax: {
        type: Number,
        min: 0,
        default: 0,
    },
    discount: {
        type: Number,
        min: 0,
        default: 0,
    },
    total: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
    },
    notes: {
        type: String,
        trim: true,
    },
    attachments: {
        type: [purchaseOrderAttachmentSchema],
        default: [],
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, { timestamps: true });

purchaseOrderSchema.index({ tenantId: 1, orderNumber: 1 }, { unique: true });
purchaseOrderSchema.index({ tenantId: 1, supplierId: 1 });
purchaseOrderSchema.index({ tenantId: 1, warehouseId: 1 });
purchaseOrderSchema.index({ tenantId: 1, status: 1 });
purchaseOrderSchema.index({ tenantId: 1, orderDate: -1 });

export { purchaseOrderSchema };
