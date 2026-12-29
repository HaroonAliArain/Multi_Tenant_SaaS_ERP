import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["direct", "group"],
        default: "direct",
    },
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    }],
    lastMessage: {
        type: String,
        default: null,
        trim: true,
    },
    lastMessageAt: {
        type: Date,
        default: null,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    isArchived: {
        type: Boolean,
        default: false,
        index: true,
    },
}, { timestamps: true });

conversationSchema.index({ tenantId: 1, lastMessageAt: -1 });
conversationSchema.index({ tenantId: 1, participants: 1 });

export { conversationSchema };
