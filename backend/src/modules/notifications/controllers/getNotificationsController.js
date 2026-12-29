import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getNotificationsService from "../services/getNotificationsService.js";

const getNotificationsController = asyncHandler(async (req, res) => {
    const notifications = await getNotificationsService({
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Notifications fetched successfully",
        data: notifications,
    });
});

export default getNotificationsController;