import deleteConversation from "../services/deleteConversationService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const deleteConversationController = async (req, res) => {
    const conversation = await deleteConversation({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        conversationId: req.params.conversationId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Conversation archived successfully",
        data: {
            conversation,
        },
    });
};

export default deleteConversationController;