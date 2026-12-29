import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({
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
            default: "",
        },
        managerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
        },
        teamMembers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Employee",
            },
        ],
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
            required: true,
        },
        deadline: {
            type: Date,
            required: true,
        },
        budget: {
            type: Number,
            required: true,
            min: 0,
        },
        status: {
            type: String,
            enum: ["planning", "active", "on_hold", "completed", "cancelled"],
            default: "planning",
            required: true,
        },
        priority: {
            type: String,
            enum: ["low", "medium", "high", "critical"],
            default: "medium",
            required: true,
        },
        progress: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
            required: true,
        },
        tags: [
            {
                type: String,
                trim: true,
            },
        ],
    }, { timestamps: true });

projectSchema.index({ tenantId: 1, name: 1 });
projectSchema.index({ tenantId: 1, managerId: 1 });
projectSchema.index({ tenantId: 1, clientId: 1 });
projectSchema.index({ tenantId: 1, status: 1 });
projectSchema.index({ tenantId: 1, priority: 1 });

export { projectSchema };