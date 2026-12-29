import getSubscriptionHistory from "../services/getSubscriptionHistoryService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getSubscriptionHistoryController = async (req, res) => {
    const result = await getSubscriptionHistory(
        req.tenantConnection,
        req.user.tenantId
    );

    return sendSuccess(res, {
        statusCode: 200,
        message: "Subscription history fetched successfully",
        data: result,
    });
};

export default getSubscriptionHistoryController;