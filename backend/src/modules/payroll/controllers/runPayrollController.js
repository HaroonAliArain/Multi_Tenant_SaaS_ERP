import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import runPayrollService from "../services/runPayrollService.js";

const runPayrollController = asyncHandler(async (req, res) => {
    const outcome = await runPayrollService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        month: req.body.month,
        year: req.body.year,
    });

    return sendSuccess(res, {
        statusCode: outcome.queued ? 202 : 200,
        message: outcome.queued
            ? "Payroll run queued for background processing"
            : "Payroll run completed",
        data: outcome,
    });
});

export default runPayrollController;
