import mongoose from "mongoose";

const purchaseOrderItemSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    purchaseOrderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PurchaseOrder",
        required: true,
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
    },
    unitCost: {
        type: Number,
        required: true,
        min: 0,
    },
    total: {
        type: Number,
        required: true,
        min: 0,
    },
}, { timestamps: true });

purchaseOrderItemSchema.index({ tenantId: 1, purchaseOrderId: 1 });
purchaseOrderItemSchema.index({ tenantId: 1, productId: 1 });

export { purchaseOrderItemSchema };