import getConversation from "../services/getConversationService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const getConversationController = async (req, res) => {
    const conversation = await getConversation({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        conversationId: req.params.conversationId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Conversation fetched successfully",
        data: {
            conversation,
        },
    });
};

export default getConversationController;