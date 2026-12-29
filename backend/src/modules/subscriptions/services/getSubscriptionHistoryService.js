import getTenantModel from "../../../core/utils/getTenantModel.js";
import { subscriptionSchema } from "../models/subscriptionModel.js";

const getSubscriptionHistory = async (
    tenantConnection, tenantId
) => {
    const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);

    const subscriptions = await Subscription.find({ tenantId })
        .sort({ createdAt: -1 })
        .lean();

    return { subscriptions, total: subscriptions.length };
};

export default getSubscriptionHistory;