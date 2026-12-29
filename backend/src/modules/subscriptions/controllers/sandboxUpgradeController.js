import mongoose from "mongoose";
import updateSubscription from "../services/updateSubscriptionService.js";
import { subscriptionPlanSchema } from "../models/subscriptionPlanModel.js";
import { sendSuccess } from "../../../core/utils/response.js";
import AppError from "../../../core/errors/appError.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const sandboxUpgradeController = async (req, res) => {
    const { planId, billingCycle = "monthly" } = req.body;

    if (!planId) {
        throw new AppError("Plan ID is required for upgrade", 400, "VALIDATION_ERROR");
    }

    const plan = await SubscriptionPlan.findById(planId).lean();
    if (!plan) {
        throw new AppError("Selected subscription plan was not found", 404, "NOT_FOUND");
    }

    const { subscription } = await updateSubscription({
        tenantConnection: req.tenantConnection,
        tenantId: req.user?.tenantId || req.tenantId || req.tenant?.tenantId,
        planId: plan._id,
        billingCycle: plan.billingCycle || billingCycle,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: `Sandbox payment processed successfully. Workspace upgraded to ${plan.name}.`,
        data: {
            plan: plan.name,
            planSlug: plan.slug,
            billingCycle: plan.billingCycle || billingCycle,
            limits: plan.limits,
            subscription,
        },
    });
};

export default sandboxUpgradeController;
