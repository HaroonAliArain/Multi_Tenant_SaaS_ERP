import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getDesignationService
    from "../services/getDesignationService.js";

const getDesignationController = asyncHandler(
    async (req, res) => {
        const designation = await getDesignationService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            designationId: req.params.id,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Designation retrieved successfully",
            data: designation,
        });
    }
);

export default getDesignationController;