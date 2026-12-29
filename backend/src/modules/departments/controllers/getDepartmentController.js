import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getDepartmentService from "../services/getDepartmentService.js";

const getDepartmentController = asyncHandler(
    async (req, res) => {
        const department = await getDepartmentService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            departmentId: req.params.id,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Department retrieved successfully",
            data: department,
        });
    }
);

export default getDepartmentController;