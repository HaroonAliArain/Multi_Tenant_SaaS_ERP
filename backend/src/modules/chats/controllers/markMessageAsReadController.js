import markMessageAsRead from "../services/markMessageAsReadService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const markMessageAsReadController = async (req, res) => {
    const message = await markMessageAsRead({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        messageId: req.params.messageId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Message marked as read successfully",
        data: {
            message,
        },
    });
};

export default markMessageAsReadController;