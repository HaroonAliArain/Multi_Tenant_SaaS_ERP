import mongoose from "mongoose";

const stockSchema = new mongoose.Schema({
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
    quantity: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
    },
    reservedQuantity: {
        type: Number,
        default: 0,
        min: 0,
    },
}, { timestamps: true });

stockSchema.index({ tenantId: 1, productId: 1, warehouseId: 1 }, { unique: true });
stockSchema.index({ tenantId: 1, warehouseId: 1 });
stockSchema.index({ tenantId: 1, productId: 1 });

export { stockSchema };