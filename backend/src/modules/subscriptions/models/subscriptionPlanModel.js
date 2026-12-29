import mongoose from "mongoose";

const subscriptionPlanSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
        lowercase: true,
        maxlength: 100,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    billingCycle: {
        type: String,
        required: true,
        enum: ["monthly", "yearly"],
    },
    features: {
        type: [String],
        default: [],
    },
    limits: {
        maxEmployees: {
            type: Number,
            min: 0,
            default: null,
        },
        maxProjects: {
            type: Number,
            min: 0,
            default: null,
        },
        maxStorage: {
            type: Number,
            min: 0,
            default: null,
        },
    },
    isActive: {
        type: Boolean,
        default: true,
        index: true,
    },
}, { timestamps: true });

subscriptionPlanSchema.index({ isActive: 1, price: 1 });

export { subscriptionPlanSchema };