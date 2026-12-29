import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteDepartmentService
    from "../services/deleteDepartmentService.js";

const deleteDepartmentController = asyncHandler(
    async (req, res) => {
        const result = await deleteDepartmentService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            departmentId: req.params.id,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Department deleted successfully",
            data: result,
        });
    }
);

export default deleteDepartmentController;