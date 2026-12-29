import sendMessage from "../services/sendMessageService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const sendMessageController = async (req, res) => {
    const message = await sendMessage({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        userId: req.user.userId,
        conversationId: req.params.conversationId,
        content: req.body.content,
        messageType: req.body.messageType,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Message sent successfully",
        data: {
            message,
        },
    });
};

export default sendMessageController;