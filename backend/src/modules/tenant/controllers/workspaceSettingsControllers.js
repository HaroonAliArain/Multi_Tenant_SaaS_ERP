import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import {
    getWorkspaceSettings,
    updateWorkspaceSettings,
} from "../services/workspaceSettingsService.js";

const getWorkspaceSettingsController = asyncHandler(async (req, res) => {
    const settings = await getWorkspaceSettings({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        message: "Workspace settings retrieved",
        data: settings,
    });
});

const updateWorkspaceSettingsController = asyncHandler(async (req, res) => {
    const settings = await updateWorkspaceSettings({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        updates: req.body,
    });

    return sendSuccess(res, {
        message: "Workspace settings updated",
        data: settings,
    });
});

export {
    getWorkspaceSettingsController,
    updateWorkspaceSettingsController,
};
