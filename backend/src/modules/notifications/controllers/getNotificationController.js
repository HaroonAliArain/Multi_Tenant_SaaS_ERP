import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getNotificationService from "../services/getNotificationService.js";

const getNotificationController = asyncHandler(async (req, res) => {
    const notification = await getNotificationService({
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        tenantConnection: req.tenantConnection,
        notificationId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Notification fetched successfully",
        data: notification,
    });
});

export default getNotificationController;