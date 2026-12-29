import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { conversationSchema } from "../models/conversationModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const getConversation = async ({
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

    const conversation = await Conversation.findOne({
        _id: conversationId,
        tenantId,
        participants: userId,
    })
        .lean();

    if (!conversation) {
        throw new AppError(
            "Conversation not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    return conversation;
};

export default getConversation;