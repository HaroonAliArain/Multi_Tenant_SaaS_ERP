import getTenantModel from "../../../core/utils/getTenantModel.js";
import Tenant from "../models/tenantModel.js";
import { workspaceSettingsSchema } from "../models/workspaceSettingsModel.js";

const defaultsFromTenant = async (tenantId) => {
    const tenant = await Tenant.findOne({ tenantId }).select("companyName").lean();
    return {
        companyName: tenant?.companyName || "",
        currency: "PKR",
        timezone: "UTC",
        workStartTime: "09:00",
        workEndTime: "17:00",
        sessionTimeoutMins: 60,
    };
};

const getWorkspaceSettings = async ({ tenantId, tenantConnection }) => {
    const Settings = getTenantModel(tenantConnection, "WorkspaceSettings", workspaceSettingsSchema);
    const existing = await Settings.findOne({ tenantId }).lean();
    if (existing) {
        return {
            companyName: existing.companyName,
            currency: existing.currency,
            timezone: existing.timezone,
            workStartTime: existing.workStartTime,
            workEndTime: existing.workEndTime,
            sessionTimeoutMins: existing.sessionTimeoutMins,
            updatedAt: existing.updatedAt,
        };
    }

    return defaultsFromTenant(tenantId);
};

const updateWorkspaceSettings = async ({ tenantId, tenantConnection, updates }) => {
    const Settings = getTenantModel(tenantConnection, "WorkspaceSettings", workspaceSettingsSchema);
    const payload = {
        companyName: updates.companyName,
        currency: updates.currency,
        timezone: updates.timezone,
        workStartTime: updates.workStartTime,
        workEndTime: updates.workEndTime,
        sessionTimeoutMins: Number(updates.sessionTimeoutMins),
    };

    const settings = await Settings.findOneAndUpdate(
        { tenantId },
        { $set: { tenantId, ...payload } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    if (payload.companyName) {
        await Tenant.updateOne(
            { tenantId },
            { $set: { companyName: payload.companyName } }
        );
    }

    return {
        companyName: settings.companyName,
        currency: settings.currency,
        timezone: settings.timezone,
        workStartTime: settings.workStartTime,
        workEndTime: settings.workEndTime,
        sessionTimeoutMins: settings.sessionTimeoutMins,
        updatedAt: settings.updatedAt,
    };
};

export { getWorkspaceSettings, updateWorkspaceSettings };
