import updateSubscription from "../services/updateSubscriptionService.js";

import { sendSuccess } from "../../../core/utils/response.js";

const updateSubscriptionController = async (req, res) => {
    const result = await updateSubscription({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        planId: req.body.planId,
        billingCycle: req.body.billingCycle,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Subscription updated successfully",
        data: result,
    });
};

export default updateSubscriptionController;