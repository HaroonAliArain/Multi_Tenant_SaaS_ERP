import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deletePayrollService from "../services/deletePayrollService.js";

const deletePayrollController = asyncHandler(async (req, res) => {
        await deletePayrollService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            payrollId: req.params.id,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Payroll deleted successfully",
            data: null,
        });
    }
);

export default deletePayrollController;