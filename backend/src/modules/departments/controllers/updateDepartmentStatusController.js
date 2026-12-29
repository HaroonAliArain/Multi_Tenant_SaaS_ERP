import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateDepartmentStatusService from "../services/updateDepartmentStatusService.js";

const updateDepartmentStatusController = asyncHandler(
    async (req, res) => {
        const department = await updateDepartmentStatusService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            departmentId: req.params.id,
            isActive: req.body.isActive,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Department status updated successfully",
            data: department,
        });
    }
);

export default updateDepartmentStatusController;