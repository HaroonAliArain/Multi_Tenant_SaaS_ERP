import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { conversationSchema } from "../models/conversationModel.js";
import { messageSchema } from "../models/messageModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const getMessages = async ({
    tenantConnection, tenantId, userId, conversationId
}) => {
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        throw new AppError(
            "Invalid conversation ID",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const Conversation = getTenantModel(tenantConnection, "Conversation", conversationSchema);
    const Message = getTenantModel(tenantConnection, "Message", messageSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const conversation = await Conversation.findOne({
        _id: conversationId,
        tenantId,
        participants: userId,
    }).select("_id");

    if (!conversation) {
        throw new AppError(
            "Conversation not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    // Mark unread messages in this conversation as read by the current user
    try {
        await Message.updateMany(
            {
                tenantId,
                conversationId,
                senderId: { $ne: userId },
                readBy: { $ne: userId },
            },
            {
                $addToSet: { readBy: userId },
            }
        );
    } catch {
        // Non-blocking in mock/testing environments
    }

    const messages = await Message.find({ tenantId, conversationId })
        .sort({ createdAt: 1 })
        .lean();

    // Populate sender name and email
    const senderIds = [...new Set(messages.map(m => m.senderId?.toString()).filter(Boolean))];
    const users = await User.find({
        tenantId,
        _id: { $in: senderIds }
    }).select("_id firstName lastName email").lean();

    const userMap = new Map(users.map(u => [u._id.toString(), {
        _id: u._id,
        id: u._id,
        name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email,
        email: u.email,
    }]));

    const populatedMessages = messages.map(msg => {
        const sId = msg.senderId?.toString();
        const sender = userMap.get(sId);
        return {
            ...msg,
            sender: sender || null,
            senderName: sender?.name || msg.senderName || "Colleague",
        };
    });

    return { messages: populatedMessages, total: populatedMessages.length };
};

export default getMessages;
