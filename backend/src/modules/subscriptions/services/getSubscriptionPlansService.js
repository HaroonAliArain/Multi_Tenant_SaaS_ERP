import mongoose from "mongoose";

import { subscriptionPlanSchema } from "../models/subscriptionPlanModel.js";

const SubscriptionPlan =
    mongoose.models.SubscriptionPlan ||
    mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const getSubscriptionPlans = async () => {
    const plans = await SubscriptionPlan.find({ isActive: true })
        .select("name slug description price billingCycle features limits isActive createdAt updatedAt")
        .sort({ price: 1 })
        .lean();

    return { plans, total: plans.length };
};

export default getSubscriptionPlans;