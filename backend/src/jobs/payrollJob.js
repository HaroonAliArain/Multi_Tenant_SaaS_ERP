import getTenantModel from "../core/utils/getTenantModel.js";
import { getTenantConnection } from "../config/tenantDb.js";
import Tenant from "../modules/tenant/models/tenantModel.js";
import { employeeSchema } from "../modules/employees/models/employeeModel.js";
import { payrollSchema } from "../modules/payroll/models/payrollModel.js";
import logger from "../core/utils/logger.js";
import { createQueue, createWorker } from "../config/redis.js";

const QUEUE_NAME = "payroll-processing";

const runPayrollForTenant = async ({ tenantId, tenantConnection: explicitConnection, month, year }) => {
    let connection = explicitConnection;
    let ownConnection = false;

    if (!connection) {
        connection = await getTenantConnection(tenantId);
        ownConnection = true;
    }

    const Employee = getTenantModel(connection, "Employee", employeeSchema);
    const Payroll = getTenantModel(connection, "Payroll", payrollSchema);

    const activeEmployees = await Employee.find({
        tenantId,
        status: "active",
    }).lean();

    let processedCount = 0;
    let skippedCount = 0;

    for (const employee of activeEmployees) {
        const existing = await Payroll.findOne({
            tenantId,
            employeeId: employee._id,
            month,
            year,
        });

        if (existing) {
            skippedCount += 1;
            continue;
        }

        const basicSalary = Number(employee.salary) || 0;
        const allowances = 0;
        const deductions = 0;
        const overtimePay = 0;
        const netSalary = Math.max(0, basicSalary + allowances + overtimePay - deductions);

        await Payroll.create({
            tenantId,
            employeeId: employee._id,
            month,
            year,
            basicSalary,
            allowances,
            deductions,
            overtimePay,
            totalDaysWorked: 30,
            totalLeaves: 0,
            netSalary,
            status: "draft",
        });

        processedCount += 1;
    }

    logger.info("Payroll run completed for tenant", {
        tenantId,
        month,
        year,
        processedCount,
        skippedCount,
    });

    return {
        tenantId,
        month,
        year,
        processedCount,
        skippedCount,
    };
};

const runPayrollJob = async (jobData = {}) => {
    const now = new Date();
    // Default to current month and year if not specified
    const month = jobData.month || (now.getMonth() + 1);
    const year = jobData.year || now.getFullYear();

    if (jobData.tenantId) {
        return runPayrollForTenant({
            tenantId: jobData.tenantId,
            tenantConnection: jobData.tenantConnection,
            month,
            year,
        });
    }

    // Process all active tenants
    const activeTenants = await Tenant.find({ status: "active" }).select("tenantId").lean();
    const results = [];

    for (const tenant of activeTenants) {
        try {
            const res = await runPayrollForTenant({
                tenantId: tenant.tenantId,
                month,
                year,
            });
            results.push(res);
        } catch (err) {
            logger.error("Error executing payroll job for tenant", {
                tenantId: tenant.tenantId,
                error: err.message,
            });
            results.push({
                tenantId: tenant.tenantId,
                error: err.message,
            });
        }
    }

    return results;
};

const payrollQueue = createQueue(QUEUE_NAME);

const payrollWorker = createWorker(QUEUE_NAME, async (job) => {
    logger.info(`Starting payroll job execution [${job.id}]`, job.data);
    return runPayrollJob(job.data);
});

export {
    runPayrollJob,
    runPayrollForTenant,
    payrollQueue,
    payrollWorker,
};
export default runPayrollJob;
