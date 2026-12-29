import mongoose from "mongoose";

const warehouseSchema = new mongoose.Schema({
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
    code: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
    },
    address: {
        type: String,
        trim: true,
    },
    managerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });

warehouseSchema.index({ tenantId: 1, code: 1 });
warehouseSchema.index({ tenantId: 1, name: 1 });
warehouseSchema.index({ tenantId: 1, managerId: 1 });
warehouseSchema.index({ tenantId: 1, isActive: 1 });

export { warehouseSchema };