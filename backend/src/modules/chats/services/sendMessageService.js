import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { conversationSchema } from "../models/conversationModel.js";
import { messageSchema } from "../models/messageModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import createNotification from "../../notifications/services/createNotificationService.js";
import { getSocketIO } from "../../../sockets/notificationEmitter.js";
import logger from "../../../core/utils/logger.js";

const sendMessage = async ({
    tenantConnection, tenantId, userId, conversationId, content, messageType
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

    const conversation = await Conversation.findOne({
        _id: conversationId,
        tenantId,
        participants: userId
    });

    if (!conversation) {
        throw new AppError(
            "Conversation not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    if (conversation.isArchived) {
        throw new AppError(
            "Cannot send message to an archived conversation",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const message = await Message.create({
        tenantId,
        conversationId,
        senderId: userId,
        content,
        messageType,
        readBy: [userId],
    });

    conversation.lastMessage = content;
    conversation.lastMessageAt = message.createdAt;

    await conversation.save();

    const recipients = conversation.participants
        .map((participantId) => participantId.toString())
        .filter((participantId) => participantId !== userId);

    const notificationResults = await Promise.allSettled(recipients.map((recipientId) =>
        createNotification({
            tenantConnection,
            tenantId,
            userId: recipientId,
            title: "New chat message",
            message: content,
            type: "system",
            referenceId: conversationId,
            referenceType: "conversation",
        })
    ));

    notificationResults.forEach((result, index) => {
        if (result.status === "rejected") {
            logger.error("Failed to create chat message notification", {
                tenantId,
                conversationId,
                recipientId: recipients[index],
                error: result.reason instanceof Error
                    ? result.reason.message
                    : String(result.reason),
            });
        }
    });

    const io = getSocketIO();
    if (io) {
        io.to(`conversation:${tenantId}:${conversationId}`).emit("message:new", { message });
        recipients.forEach((recipientId) => {
            io.to(`user:${tenantId}:${recipientId}`).emit("message:new", {
                message,
                conversationId,
            });
        });
    }

    return message;
};

export default sendMessage;