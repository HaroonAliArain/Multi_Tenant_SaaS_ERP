import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    warehouseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Warehouse",
        required: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["purchase", "sale", "return", "adjustment", "transfer_in", "transfer_out"],
    },
    quantity: {
        type: Number,
        required: true,
        min: 0,
    },
    referenceType: {
        type: String,
        enum: ["purchase_order", "sale", "return", "transfer", "manual"],
    },
    referenceId: {
        type: mongoose.Schema.Types.ObjectId,
    },
    notes: {
        type: String,
        trim: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, { timestamps: true });

stockMovementSchema.index({ tenantId: 1, productId: 1 });
stockMovementSchema.index({ tenantId: 1, warehouseId: 1 });
stockMovementSchema.index({ tenantId: 1, type: 1 });
stockMovementSchema.index({ tenantId: 1, referenceType: 1, referenceId: 1 });
stockMovementSchema.index({ tenantId: 1, createdAt: -1 });

export { stockMovementSchema };