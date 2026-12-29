import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema({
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
    email: {
        type: String,
        trim: true,
        lowercase: true,
    },
    phone: {
        type: String,
        trim: true,
    },
    company: {
        type: String,
        trim: true,
    },
    address: {
        type: String,
        trim: true,
    },
    contactPerson: {
        type: String,
        trim: true,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });

supplierSchema.index({ tenantId: 1, name: 1 });
supplierSchema.index({ tenantId: 1, email: 1 });
supplierSchema.index({ tenantId: 1, isActive: 1 });

export { supplierSchema };