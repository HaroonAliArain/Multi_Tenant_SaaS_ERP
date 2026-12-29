import { sendSuccess } from "../../../core/utils/response.js";
import createCheckoutSession from "../services/createCheckoutSessionService.js";

const createCheckoutSessionController = async (req, res) => {
    const result = await createCheckoutSession({
        tenantConnection: req.tenantConnection,
        tenantId: req.user.tenantId,
        planId: req.body.planId,
        billingCycle: req.body.billingCycle,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Stripe checkout session created successfully",
        data: result,
    });
};

export default createCheckoutSessionController;