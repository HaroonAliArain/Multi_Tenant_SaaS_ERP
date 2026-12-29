import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    projectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project",
        required: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
        default: "",
    },
    dueDate: {
        type: Date,
    },
}, { timestamps: true });

milestoneSchema.index({ tenantId: 1, projectId: 1 });

export { milestoneSchema };
