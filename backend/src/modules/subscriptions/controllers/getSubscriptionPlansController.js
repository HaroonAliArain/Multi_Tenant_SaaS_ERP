import getSubscriptionPlans from "../services/getSubscriptionPlansService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getSubscriptionPlansController = async (req, res) => {
    const result = await getSubscriptionPlans();

    return sendSuccess(res, {
        statusCode: 200,
        message: "Subscription plans fetched successfully",
        data: result,
    });
};

export default getSubscriptionPlansController;