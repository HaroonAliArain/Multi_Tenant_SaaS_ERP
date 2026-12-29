import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { notificationSchema } from "../models/notificationModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";
import { emitNotification } from "../../../sockets/notificationEmitter.js";

const createNotificationService = async ({
    tenantId, tenantConnection, userId, title, message, type, referenceId, referenceType
}) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError(
            "Invalid user ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (referenceId !== undefined && !mongoose.Types.ObjectId.isValid(referenceId)) {
        throw new AppError(
            "Invalid reference ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Notification = getTenantModel(tenantConnection, "Notification", notificationSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const user = await User.findOne({ _id: userId, tenantId });

    if (!user) {
        throw new AppError(
            "User not found",
            404,
            "NOT_FOUND"
        );
    }

    const notification = await Notification.create({
        tenantId,
        userId,
        title,
        message,
        type,
        referenceId,
        referenceType,
    });

    emitNotification({ tenantId, userId, notification });

    return notification;
};

export default createNotificationService;