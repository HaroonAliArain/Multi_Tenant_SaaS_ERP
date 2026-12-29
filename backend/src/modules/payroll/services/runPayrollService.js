import { canUseBullmq, enqueuePayrollRun } from "../../../jobs/queueProducers.js";
import { runPayrollForTenant } from "../../../jobs/payrollJob.js";

const runPayrollService = async ({ tenantId, tenantConnection, month, year }) => {
    const now = new Date();
    const resolvedMonth = month || (now.getMonth() + 1);
    const resolvedYear = year || now.getFullYear();

    // Prefer the request-scoped tenant connection for inline execution.
    if (!canUseBullmq()) {
        const result = await runPayrollForTenant({
            tenantId,
            tenantConnection,
            month: resolvedMonth,
            year: resolvedYear,
        });
        return { queued: false, mode: "inline", result };
    }

    return enqueuePayrollRun({
        tenantId,
        month: resolvedMonth,
        year: resolvedYear,
    });
};

export default runPayrollService;
