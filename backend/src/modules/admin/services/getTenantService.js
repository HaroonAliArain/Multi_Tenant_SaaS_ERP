import mongoose from "mongoose";

import Tenant from "../../tenant/models/tenantModel.js";
import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import { getTenantConnection } from "../../../config/tenantDb.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { subscriptionSchema } from "../../subscriptions/models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../../subscriptions/models/subscriptionPlanModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const getTenant = async (tenantId) => {
    const tenant = await Tenant.findOne({ tenantId })
        .select("tenantId companyName slug databaseName status plan createdAt updatedAt")
        .lean();

    if (!tenant) {
        throw new AppError(
            "Tenant not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    let planDetails = null;
    let subscription = null;
    let usage = { users: 0, employees: 0 };

    try {
        const planSlug = String(tenant.plan || "free").toLowerCase().split("-")[0];
        planDetails = await SubscriptionPlan.findOne({ slug: planSlug, isActive: true }).lean();
        if (!planDetails) {
            planDetails = await SubscriptionPlan.findOne({
                slug: new RegExp(`^${planSlug}`, "i"),
                isActive: true,
            }).lean();
        }
    } catch {
        planDetails = null;
    }

    if (tenant.databaseName) {
        try {
            const connection = await getTenantConnection(tenant.databaseName);
            const Subscription = getTenantModel(connection, "Subscription", subscriptionSchema);
            const User = getTenantModel(connection, "User", userSchema);
            const Employee = getTenantModel(connection, "Employee", employeeSchema);

            subscription = await Subscription.findOne({ tenantId: tenant.tenantId }).lean();
            usage = {
                users: await User.countDocuments({ tenantId: tenant.tenantId }),
                employees: await Employee.countDocuments({ tenantId: tenant.tenantId }),
            };

            if (subscription?.planId && !planDetails) {
                planDetails = await SubscriptionPlan.findById(subscription.planId).lean();
            }
        } catch {
            // Detail enrichment is best-effort for the admin drawer.
        }
    }

    return {
        ...tenant,
        planDetails: planDetails
            ? {
                id: planDetails._id,
                name: planDetails.name,
                slug: planDetails.slug,
                price: planDetails.price,
                billingCycle: planDetails.billingCycle,
                limits: planDetails.limits || {},
                features: planDetails.features || [],
            }
            : null,
        subscription: subscription
            ? {
                id: subscription._id,
                status: subscription.status,
                billingCycle: subscription.billingCycle,
                startDate: subscription.startDate,
                currentPeriodEnd: subscription.currentPeriodEnd,
                autoRenew: subscription.autoRenew,
            }
            : null,
        usage,
    };
};

export default getTenant;
