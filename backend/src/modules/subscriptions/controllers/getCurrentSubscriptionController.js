import getCurrentSubscription from "../services/getCurrentSubscriptionService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getCurrentSubscriptionController = async (req, res) => {
    const result = await getCurrentSubscription(
        req.tenantConnection,
        req.user.tenantId
    );

    return sendSuccess(res, {
        statusCode: 200,
        message: "Current subscription fetched successfully",
        data: result,
    });
};

export default getCurrentSubscriptionController;