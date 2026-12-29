import createConversation from "../services/createConversationService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const createConversationController = async (req, res) => {
    const conversation = await createConversation({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        type: req.body.type,
        participants: req.body.participants,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Conversation created successfully",
        data: {
            conversation,
        },
    });
};

export default createConversationController;