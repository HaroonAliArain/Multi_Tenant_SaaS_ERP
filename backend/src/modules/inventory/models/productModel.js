import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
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
    description: {
        type: String,
        trim: true,
    },
    sku: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
    },
    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true,
    },
    warehouseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Warehouse",
        required: true,
    },
    supplierId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Supplier",
        required: true,
    },
    unitPrice: {
        type: Number,
        required: true,
        min: 0,
    },
    costPrice: {
        type: Number,
        required: true,
        min: 0,
    },
    quantity: {
        type: Number,
        default: 0,
        min: 0,
    },
    lowStockAlert: {
        type: Number,
        default: 0,
        min: 0,
    },
    unit: {
        type: String,
        required: true,
        trim: true,
    },
    images: {
        type: [String],
        default: [],
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });

productSchema.index({ tenantId: 1, sku: 1 });
productSchema.index({ tenantId: 1, categoryId: 1 });
productSchema.index({ tenantId: 1, warehouseId: 1 });
productSchema.index({ tenantId: 1, supplierId: 1 }); 
productSchema.index({ tenantId: 1, isActive: 1 });

export { productSchema };