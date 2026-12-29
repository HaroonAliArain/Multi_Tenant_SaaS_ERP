import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateDesignationService from "../services/updateDesignationService.js";

const updateDesignationController = asyncHandler(
    async (req, res) => {
        const designation = await updateDesignationService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            designationId: req.params.id,

            title: req.body.title,
            departmentId: req.body.departmentId,
            level: req.body.level,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Designation updated successfully",
            data: designation,
        });
    }
);

export default updateDesignationController;