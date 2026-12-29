import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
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
        isActive: {
            type: Boolean,
            default: true,
        },
    }, { timestamps: true });

categorySchema.index({ tenantId: 1, name: 1 });
categorySchema.index({ tenantId: 1, isActive: 1 });

export { categorySchema };