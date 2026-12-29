import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteDesignationService
    from "../services/deleteDesignationService.js";

const deleteDesignationController = asyncHandler(
    async (req, res) => {
        const result = await deleteDesignationService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            designationId: req.params.id,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Designation deleted successfully",
            data: result,
        });
    }
);

export default deleteDesignationController;