import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteNotificationService from "../services/deleteNotificationService.js";

const deleteNotificationController = asyncHandler(async (req, res) => {
    const notification = await deleteNotificationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        notificationId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Notification deleted successfully",
        data: notification,
    });
});

export default deleteNotificationController;