import getMessages from "../services/getMessagesService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const getMessagesController = async (req, res) => {
    const result = await getMessages({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        conversationId: req.params.conversationId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Messages fetched successfully",
        data: result,
    });
};

export default getMessagesController;