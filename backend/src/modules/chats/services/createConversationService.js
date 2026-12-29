import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { conversationSchema } from "../models/conversationModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const createConversation = async ({
    tenantConnection, tenantId, userId, type, participants
}) => {
    const Conversation = getTenantModel(tenantConnection, "Conversation", conversationSchema);

    const uniqueParticipants = [
        ...new Set([...participants, userId])
    ];

    if (type === "direct" && uniqueParticipants.length !== 2) {
        throw new AppError(
            "Direct conversation must have exactly 2 participants",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    if (type === "group" && uniqueParticipants.length < 2) {
        throw new AppError(
            "Group conversation must have at least 2 participants",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const invalidParticipant = uniqueParticipants.some((participantId) =>
        !mongoose.Types.ObjectId.isValid(participantId)
    );

    if (invalidParticipant) {
        throw new AppError(
            "One or more participant IDs are invalid",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);

    const users = await User.find({
        _id: { $in: uniqueParticipants },
        tenantId,
    }).select("_id");

    if (users.length !== uniqueParticipants.length) {
        throw new AppError(
            "One or more participants were not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    if (type === "direct") {
        const existingConversation = await Conversation.findOne({
            tenantId,
            type: "direct",
            participants: {
                $all: uniqueParticipants,
            },
        });

        if (existingConversation) {
            return existingConversation;
        }
    }

    const conversation = await Conversation.create({
        tenantId,
        type,
        participants: uniqueParticipants,
        createdBy: userId,
    });

    return conversation;
};

export default createConversation;