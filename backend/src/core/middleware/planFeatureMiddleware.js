import AppError from "../errors/appError.js";

export const PLAN_TIERS = {
    free: 0,
    starter: 1,
    professional: 2,
    enterprise: 3,
};

export const basePlanSlug = (value) => String(value || "free")
    .toLowerCase()
    .trim()
    .split("-")[0];

/**
 * Blocks API access to modules that require a higher subscription tier
 * than the tenant's current plan (same ladder as frontend PlanGate / Sidebar).
 *
 * Expects tenantContextMiddleware to have set req.tenant.
 */
const requirePlanMin = (planMin = "free") => (req, res, next) => {
    if (req.user?.role === "super_admin") {
        return next();
    }

    if (!req.tenant?.plan) {
        return next(
            new AppError(
                "Plan feature checks require a resolved tenant context",
                500,
                "TENANT_CONTEXT_INVALID"
            )
        );
    }

    const current = PLAN_TIERS[basePlanSlug(req.tenant.plan)] ?? 0;
    const required = PLAN_TIERS[basePlanSlug(planMin)] ?? 0;

    if (current < required) {
        return next(
            new AppError(
                `This module requires the ${planMin} plan or higher. Upgrade in Billing to continue.`,
                403,
                "PLAN_FEATURE_LOCKED",
                {
                    currentPlan: basePlanSlug(req.tenant.plan),
                    requiredPlan: basePlanSlug(planMin),
                }
            )
        );
    }

    return next();
};

export default requirePlanMin;
