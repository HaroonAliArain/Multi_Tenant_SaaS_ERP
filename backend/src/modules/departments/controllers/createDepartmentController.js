import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createDepartmentService from "../services/createDepartmentService.js";

const createDepartmentController = asyncHandler(
    async (req, res) => {
        const department = await createDepartmentService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            name: req.body.name,
            description: req.body.description,
            managerId: req.body.managerId,
            parentDepartmentId: req.body.parentDepartmentId,
        });

        return sendSuccess(res, {
            statusCode: 201,
            message: "Department created successfully",
            data: department,
        });
    }
);

export default createDepartmentController;