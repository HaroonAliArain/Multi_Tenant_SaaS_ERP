import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { conversationSchema } from "../models/conversationModel.js";
import { messageSchema } from "../models/messageModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const markMessageAsRead = async ({
    tenantConnection, tenantId, userId, messageId
}) => {
    if (!mongoose.Types.ObjectId.isValid(messageId)) {
        throw new AppError(
            "Invalid message ID",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const Conversation = getTenantModel(tenantConnection, "Conversation", conversationSchema);
    const Message = getTenantModel(tenantConnection, "Message", messageSchema);

    const message = await Message.findOne({ _id: messageId, tenantId });

    if (!message) {
        throw new AppError(
            "Message not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    const conversation = await Conversation.findOne({
        _id: message.conversationId,
        tenantId,
        participants: userId,
    }).select("_id");

    if (!conversation) {
        throw new AppError(
            "You do not have access to this conversation",
            403,
            ERROR_CODES.FORBIDDEN
        );
    }

    const alreadyRead = message.readBy.some(
        (readUserId) => readUserId.toString() === userId.toString()
    );

    if (!alreadyRead) {
        message.readBy.push(userId);
        await message.save();
    }

    return message;
};

export default markMessageAsRead;