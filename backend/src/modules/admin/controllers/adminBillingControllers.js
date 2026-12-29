import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import * as service from "../services/adminBillingService.js";

const respond = (handler, message, statusCode = 200) => asyncHandler(async (req, res) => {
    const data = await handler({
        ...req.query,
        ...(req.params.id ? { id: req.params.id } : {}),
        ...(req.body && Object.keys(req.body).length ? { data: req.body } : {}),
    });
    return sendSuccess(res, { statusCode, message, data });
});

export const listAdminSubscriptionsController = respond(service.listAdminSubscriptions, "Subscriptions fetched successfully");
export const listAdminPaymentsController = respond(service.listAdminPayments, "Payments fetched successfully");
export const adminBillingAnalyticsController = respond(service.getAdminBillingAnalytics, "Billing analytics fetched successfully");
export const listAdminPlansController = respond(service.listAdminPlans, "Subscription plans fetched successfully");
export const createAdminPlanController = respond(service.createAdminPlan, "Subscription plan created successfully", 201);
export const updateAdminPlanController = respond(service.updateAdminPlan, "Subscription plan updated successfully");
