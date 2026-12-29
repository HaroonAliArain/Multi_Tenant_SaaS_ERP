import getConversations from "../services/getConversationsService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const getConversationsController = async (req, res) => {
    const result = await getConversations({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Conversations fetched successfully",
        data: result,
    });
};

export default getConversationsController;