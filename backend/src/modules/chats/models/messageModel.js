import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    conversationId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
        maxlength: 5000,
    },
    messageType: {
        type: String,
        enum: ["text"],
        default: "text",
    },
    readBy: [{
        type: mongoose.Schema.Types.ObjectId,
    }],
}, { timestamps: true });

messageSchema.index({ tenantId: 1, conversationId: 1, createdAt: -1 });
messageSchema.index({ tenantId: 1, senderId: 1 });

export { messageSchema };
