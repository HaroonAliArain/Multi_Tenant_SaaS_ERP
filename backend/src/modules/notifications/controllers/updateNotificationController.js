import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateNotificationService from "../services/updateNotificationService.js";

const updateNotificationController = asyncHandler(async (req, res) => {
    const notification = await updateNotificationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        notificationId: req.params.id,
        title: req.body.title,
        message: req.body.message,
        type: req.body.type,
        referenceId: req.body.referenceId,
        referenceType: req.body.referenceType,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Notification updated successfully",
        data: notification,
    });
});

export default updateNotificationController;