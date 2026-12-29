import mongoose from "mongoose";

const taskCommentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    message: {
        type: String,
        required: true,
        trim: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
}, { _id: true });

const taskTimeLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        default: null,
    },
    employeeName: {
        type: String,
        trim: true,
        default: "",
    },
    hours: {
        type: Number,
        required: true,
        min: 0.01,
    },
    date: {
        type: Date,
        default: Date.now,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
}, { _id: true });

const taskSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    projectId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Project",
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
    },
    assigneeId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Employee",
    },
    reporterId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Employee",
    },
    sprintId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Sprint",
    },
    milestoneId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Milestone",
    },
    status: {
        type: String,
        enum: ["todo", "in_progress", "review", "done"],
        default: "todo",
    },
    priority: {
        type: String,
        enum: ["low", "medium", "high", "critical"],
        default: "medium",
    },
    dueDate: {
        type: Date,
    },
    estimatedHours: {
        type: Number,
        min: 0,
        default: 0,
    },
    loggedHours: {
        type: Number,
        min: 0,
        default: 0,
    },
    tags: {
        type: [String],
        default: [],
    },
    attachments: {
        type: [String],
        default: [],
    },
    comments: {
        type: [taskCommentSchema],
        default: [],
    },
    timeLogs: {
        type: [taskTimeLogSchema],
        default: [],
    },
}, { timestamps: true }
);

taskSchema.index({ tenantId: 1, projectId: 1 });
taskSchema.index({ tenantId: 1, assigneeId: 1 });
taskSchema.index({ tenantId: 1, status: 1 });
taskSchema.index({ tenantId: 1, dueDate: 1 });

export { taskSchema };
