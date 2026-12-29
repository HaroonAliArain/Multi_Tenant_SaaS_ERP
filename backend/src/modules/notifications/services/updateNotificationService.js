import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { notificationSchema } from "../models/notificationModel.js";

import AppError from "../../../core/errors/appError.js";

const updateNotificationService = async ({
    tenantId, tenantConnection, notificationId, title, message, type, referenceId, referenceType
}) => {
    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
        throw new AppError(
            "Invalid notification ID",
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

    const notification = await Notification.findOne({ _id: notificationId, tenantId });

    if (!notification) {
        throw new AppError(
            "Notification not found",
            404,
            "NOT_FOUND"
        );
    }

    if (title !== undefined) {
        notification.title = title;
    }

    if (message !== undefined) {
        notification.message = message;
    }

    if (type !== undefined) {
        notification.type = type;
    }

    if (referenceId !== undefined) {
        notification.referenceId = referenceId;
    }

    if (referenceType !== undefined) {
        notification.referenceType = referenceType;
    }

    await notification.save();

    return notification;
};

export default updateNotificationService;