import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getDesignationsService
    from "../services/getDesignationsService.js";

const getDesignationsController = asyncHandler(
    async (req, res) => {
        const designations = await getDesignationsService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Designations retrieved successfully",
            data: designations,
        });
    }
);

export default getDesignationsController;