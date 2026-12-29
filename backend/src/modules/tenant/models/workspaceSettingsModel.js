import mongoose from "mongoose";

const workspaceSettingsSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true,
    },
    companyName: {
        type: String,
        trim: true,
        maxlength: 150,
        default: "",
    },
    currency: {
        type: String,
        trim: true,
        uppercase: true,
        maxlength: 8,
        default: "PKR",
    },
    timezone: {
        type: String,
        trim: true,
        maxlength: 64,
        default: "UTC",
    },
    workStartTime: {
        type: String,
        trim: true,
        default: "09:00",
    },
    workEndTime: {
        type: String,
        trim: true,
        default: "17:00",
    },
    sessionTimeoutMins: {
        type: Number,
        min: 5,
        max: 1440,
        default: 60,
    },
}, { timestamps: true });

export { workspaceSettingsSchema };
