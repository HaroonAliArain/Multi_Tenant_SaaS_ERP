import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import markNotificationReadService from "../services/markNotificationReadService.js";

const markNotificationReadController = asyncHandler(async (req, res) => {
    const notification = await markNotificationReadService({
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        tenantConnection: req.tenantConnection,
        notificationId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Notification marked as read successfully",
        data: notification,
    });
});

export default markNotificationReadController;