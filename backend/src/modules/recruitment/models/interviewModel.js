import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Application",
        required: true,
    },
    interviewerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["phone", "video", "in_person", "technical", "hr", "final"],
    },
    scheduledAt: {
        type: Date,
        required: true,
    },
    duration: {
        type: Number,
        min: 1,
    },
    location: {
        type: String,
        trim: true,
    },
    meetingLink: {
        type: String,
        trim: true,
    },
    status: {
        type: String,
        required: true,
        enum: ["scheduled", "completed", "cancelled", "rescheduled"],
        default: "scheduled",
    },
    feedback: {
        type: String,
        trim: true,
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
    },
    notes: {
        type: String,
        trim: true,
    },
}, { timestamps: true });

interviewSchema.index({ tenantId: 1, applicationId: 1 });
interviewSchema.index({ tenantId: 1, interviewerId: 1 });
interviewSchema.index({ tenantId: 1, scheduledAt: 1 });
interviewSchema.index({ tenantId: 1, status: 1 });

export { interviewSchema };