import Tenant from "../modules/tenant/models/tenantModel.js";
import { getTenantConnection } from "../config/tenantDb.js";
import getTenantModel from "../core/utils/getTenantModel.js";
import { employeeSchema } from "../modules/employees/models/employeeModel.js";
import { attendanceSchema } from "../modules/attendance/models/attendanceModel.js";
import { leaveSchema } from "../modules/leaves/models/leaveModel.js";
import { payrollSchema } from "../modules/payroll/models/payrollModel.js";
import { projectSchema } from "../modules/projects/models/projectModel.js";
import { taskSchema } from "../modules/tasks/models/taskModel.js";
import { financeTransactionSchema } from "../modules/finance/models/financeTransactionModel.js";
import logger from "../core/utils/logger.js";
import { createQueue, createWorker } from "../config/redis.js";

const QUEUE_NAME = "ai-analytics-aggregation";

// In-memory analytics cache store for quick tenant analytics retrieval
const analyticsCache = new Map();

const aggregateTenantData = async (tenantId, explicitConnection) => {
    let connection = explicitConnection;
    if (!connection) {
        connection = await getTenantConnection(tenantId);
    }

    const Employee = getTenantModel(connection, "Employee", employeeSchema);
    const Attendance = getTenantModel(connection, "Attendance", attendanceSchema);
    const Leave = getTenantModel(connection, "Leave", leaveSchema);
    const Payroll = getTenantModel(connection, "Payroll", payrollSchema);
    const Project = getTenantModel(connection, "Project", projectSchema);
    const Task = getTenantModel(connection, "Task", taskSchema);
    const FinanceTransaction = getTenantModel(connection, "FinanceTransaction", financeTransactionSchema);

    const [
        totalEmployees,
        activeEmployees,
        totalAttendanceRecords,
        pendingLeaves,
        totalPayrolls,
        activeProjects,
        completedTasks,
        pendingTasks,
        financialTotals,
    ] = await Promise.all([
        Employee.countDocuments({ tenantId }),
        Employee.countDocuments({ tenantId, status: "active" }),
        Attendance.countDocuments({ tenantId }),
        Leave.countDocuments({ tenantId, status: "pending" }),
        Payroll.countDocuments({ tenantId }),
        Project.countDocuments({ tenantId, status: "in_progress" }),
        Task.countDocuments({ tenantId, status: "done" }),
        Task.countDocuments({ tenantId, status: { $ne: "done" } }),
        FinanceTransaction.aggregate([
            { $match: { tenantId } },
            {
                $group: {
                    _id: "$type",
                    totalAmount: { $sum: "$amount" },
                    count: { $sum: 1 },
                },
            },
        ]),
    ]);

    const snapshot = {
        tenantId,
        aggregatedAt: new Date().toISOString(),
        workforce: {
            totalEmployees,
            activeEmployees,
            totalAttendanceRecords,
            pendingLeaves,
            totalPayrolls,
        },
        operations: {
            activeProjects,
            completedTasks,
            pendingTasks,
        },
        finance: Object.fromEntries(
            financialTotals.map((item) => [item._id, { count: item.count, amount: item.totalAmount }])
        ),
    };

    analyticsCache.set(tenantId, snapshot);
    return snapshot;
};

const runAiAnalyticsJob = async (jobData = {}) => {
    logger.info("Executing AI analytics background aggregation", { jobData });

    if (jobData.tenantId) {
        const result = await aggregateTenantData(jobData.tenantId, jobData.tenantConnection);
        return result;
    }

    const activeTenants = await Tenant.find({ status: "active" }).select("tenantId").lean();
    const results = [];

    for (const tenant of activeTenants) {
        try {
            const data = await aggregateTenantData(tenant.tenantId);
            results.push(data);
        } catch (error) {
            logger.error("Failed AI analytics aggregation for tenant", {
                tenantId: tenant.tenantId,
                error: error.message,
            });
        }
    }

    return results;
};

const getCachedAnalytics = (tenantId) => analyticsCache.get(tenantId) || null;

const aiAnalyticsQueue = createQueue(QUEUE_NAME);

const aiAnalyticsWorker = createWorker(QUEUE_NAME, async (job) => {
    logger.info(`Starting AI analytics job execution [${job.id}]`, job.data);
    return runAiAnalyticsJob(job.data);
});

export {
    runAiAnalyticsJob,
    aggregateTenantData,
    getCachedAnalytics,
    aiAnalyticsQueue,
    aiAnalyticsWorker,
};
export default runAiAnalyticsJob;
