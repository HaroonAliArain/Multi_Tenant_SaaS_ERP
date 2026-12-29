import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateDesignationStatusService from "../services/updateDesignationStatusService.js";

const updateDesignationStatusController = asyncHandler(
    async (req, res) => {
        const designation = await updateDesignationStatusService({
                tenantId: req.user.tenantId,
                tenantConnection: req.tenantConnection,
                designationId: req.params.id,
                isActive: req.body.isActive,
            });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Designation status updated successfully",
            data: designation,
        });
    }
);

export default updateDesignationStatusController;