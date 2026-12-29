import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateDepartmentService from "../services/updateDepartmentService.js";

const updateDepartmentController = asyncHandler(
    async (req, res) => {
        const department = await updateDepartmentService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            departmentId: req.params.id,
            name: req.body.name,
            description: req.body.description,
            managerId: req.body.managerId,
            parentDepartmentId:
                req.body.parentDepartmentId,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Department updated successfully",
            data: department,
        });
    }
);

export default updateDepartmentController;