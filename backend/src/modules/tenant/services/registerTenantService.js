import bcrypt from "bcryptjs";
import crypto from "crypto";
import mongoose from "mongoose";

import Tenant from "../models/tenantModel.js";

import { getTenantConnection, closeTenantConnection } from "../../../config/tenantDb.js";

import getTenantModels from "../utils/tenantModels.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { subscriptionSchema } from "../../subscriptions/models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../../subscriptions/models/subscriptionPlanModel.js";
import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const registerTenant = async ({ companyName, owner }) => {
    const { firstName, lastName, email, password } = owner;

    // 1. Generate tenant identifiers
    const tenantId = `tenant_${crypto.randomUUID()}`;
    const databaseName = `tenant_${crypto.randomBytes(8).toString("hex")}`;

    const slug = companyName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

    // 2. Check duplicate slug
    const existingTenant = await Tenant.findOne({slug});

    if (existingTenant) {
        throw new AppError(
            "A tenant with this company name already exists",
            409,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    // 3. Create tenant in Platform DB
       const tenant = await Tenant.create({
        tenantId,
        companyName: companyName.trim(),
        slug,
        databaseName,
        status: "pending",
        plan: "free",
    });

    let tenantConnection = null;

    try {
        // 4. Connect to Tenant DB
        tenantConnection = await getTenantConnection(databaseName);

        // 5. Register Tenant models
        const { User } = getTenantModels(tenantConnection);

        // 6. Check owner email
        const existingOwner = await User.findOne({tenantId, email});

        if (existingOwner) {
            throw new AppError(
                "A user with this email already exists in this tenant",
                409,
                ERROR_CODES.VALIDATION_ERROR
            );
        }

        // 7. Hash owner password
        const passwordHash = await bcrypt.hash(password, 12);

        
        // 8. Create Company Owner
        const ownerUser = await User.create({
            tenantId,
            firstName,
            lastName,
            email,
            passwordHash,
            role: "company_owner",
            employeeId: null,
            isActive: true,
        });

        // 9. Create Free Tier subscription so Billing + plan limits stay consistent
        const freePlan = await SubscriptionPlan.findOne({ slug: "free", isActive: true }).lean();
        if (freePlan) {
            const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);
            await Subscription.create({
                tenantId,
                planId: freePlan._id,
                status: "active",
                billingCycle: freePlan.billingCycle || "monthly",
                startDate: new Date(),
                endDate: null,
                autoRenew: false,
            });
        }

        // 10. Activate Tenant
        tenant.status = "active";
        await tenant.save();

        // 11. Return safe data
        return {
            tenant: {
                id: tenant._id,
                tenantId: tenant.tenantId,
                companyName: tenant.companyName,
                slug: tenant.slug,
                databaseName: tenant.databaseName,
                status: tenant.status,
                plan: tenant.plan,
                createdAt: tenant.createdAt,
                updatedAt: tenant.updatedAt,
            },
            owner: {
                id: ownerUser._id,
                tenantId: ownerUser.tenantId,
                firstName: ownerUser.firstName,
                lastName: ownerUser.lastName,
                email: ownerUser.email,
                role: ownerUser.role,
                isActive: ownerUser.isActive,
                createdAt: ownerUser.createdAt,
                updatedAt: ownerUser.updatedAt,
            },
        };
    } catch (error) {
        // Rollback: If tenant database setup or owner creation fails, remove the Platform DB tenant record.
        if (tenantConnection) {
            await closeTenantConnection(databaseName)
                .catch(() => {});
        }

        await Tenant.deleteOne({_id: tenant._id})
            .catch(() => {});

        throw error;
    }
};

export default registerTenant;