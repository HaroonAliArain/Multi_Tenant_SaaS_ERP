import { sendSuccess } from "../../../core/utils/response.js";
import cancelSubscription from "../services/cancelSubscriptionService.js";

const cancelSubscriptionController = async (req, res) => {
    const subscription = await cancelSubscription({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Subscription cancellation scheduled successfully",
        data: { subscription },
    });
};

export default cancelSubscriptionController;