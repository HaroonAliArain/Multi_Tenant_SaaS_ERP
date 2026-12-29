import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createNotificationService from "../services/createNotificationService.js";

const createNotificationController = asyncHandler(async (req, res) => {
    const notification = await createNotificationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.body.userId,
        title: req.body.title,
        message: req.body.message,
        type: req.body.type,
        referenceId: req.body.referenceId,
        referenceType: req.body.referenceType,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Notification created successfully",
        data: notification,
    });
});

export default createNotificationController;