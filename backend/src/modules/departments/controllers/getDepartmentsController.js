import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getDepartmentsService from "../services/getDepartmentsService.js";

const getDepartmentsController = asyncHandler(
    async (req, res) => {
        const departments = await getDepartmentsService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Departments retrieved successfully",
            data: departments,
        });
    }
);

export default getDepartmentsController;