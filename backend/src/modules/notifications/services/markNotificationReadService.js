import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { notificationSchema } from "../models/notificationModel.js";

import AppError from "../../../core/errors/appError.js";

const markNotificationReadService = async ({
    tenantId, userId, tenantConnection, notificationId
}) => {
    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
        throw new AppError(
            "Invalid notification ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Notification = getTenantModel(tenantConnection, "Notification", notificationSchema);

    const notification = await Notification.findOne({ _id: notificationId, tenantId, userId });

    if (!notification) {
        throw new AppError(
            "Notification not found",
            404,
            "NOT_FOUND"
        );
    }

    notification.isRead = true;
    await notification.save();

    return notification;
};

export default markNotificationReadService;