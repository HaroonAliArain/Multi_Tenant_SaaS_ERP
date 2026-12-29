import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { getCachedAnalytics } from "../../../jobs/aiAnalyticsJob.js";
import { enqueueAiAnalytics } from "../../../jobs/queueProducers.js";
import createOpenAiClient from "./openAiClient.js";

import { employeeSchema } from "../../employees/models/employeeModel.js";
import { attendanceSchema } from "../../attendance/models/attendanceModel.js";
import { leaveSchema } from "../../leaves/models/leaveModel.js";
import { payrollSchema } from "../../payroll/models/payrollModel.js";
import { projectSchema } from "../../projects/models/projectModel.js";
import { taskSchema } from "../../tasks/models/taskModel.js";
import { financeTransactionSchema } from "../../finance/models/financeTransactionModel.js";
import { productSchema } from "../../inventory/models/productModel.js";
import { applicationSchema } from "../../recruitment/models/applicationModel.js";
import { customerSchema } from "../../crm/models/customerModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";

const reportModels = {
    attendance: [["Attendance", attendanceSchema]],
    leave: [["Leave", leaveSchema]],
    payroll: [["Payroll", payrollSchema]],
    employees: [["Employee", employeeSchema]],
    projects: [["Project", projectSchema], ["Task", taskSchema]],
    finance: [["FinanceTransaction", financeTransactionSchema]],
    inventory: [["Product", productSchema]],
    recruitment: [["Application", applicationSchema]],
};

const CHAT_SYSTEM_PROMPT = [
    "You are the AI Assistant for a multi-tenant SaaS ERP.",
    "Answer ONLY from the supplied tenant-scoped ERP data (metrics, modules, searchMatches, period).",
    "Cover workforce, attendance, leave, payroll, projects/tasks, finance, inventory, CRM, and recruitment when the data supports it.",
    "If the question needs data that is missing, say clearly what is missing — do not invent numbers, names, or departments.",
    "Be concise, factual, and use the same module vocabulary as the product.",
    "Format answers for chat readability: short opening sentence, then bullet lists or numbered points when listing metrics, use **bold** for key totals, and avoid dumping one giant paragraph.",
    "Never request or disclose credentials, secrets, or protected personal traits.",
].join(" ");

const monthStartUtc = (date = new Date()) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

const buildMetrics = async (tenantConnection, tenantId, reportType) => {
    const modelsToCount = reportType
        ? reportModels[reportType]
        : Object.values(reportModels).flat();

    const entries = await Promise.all(modelsToCount.map(async ([name, schema]) => {
        const Model = getTenantModel(tenantConnection, name, schema);
        const filter = { tenantId };
        const [total, byStatus] = await Promise.all([
            Model.countDocuments(filter),
            Model.aggregate([
                { $match: filter },
                { $group: { _id: "$status", count: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
        ]);

        return [name, {
            total,
            byStatus: Object.fromEntries(
                byStatus.filter((entry) => entry._id).map((entry) => [entry._id, entry.count])
            ),
        }];
    }));

    const metrics = Object.fromEntries(entries);

    if (reportType === "finance" || !reportType) {
        const FinanceTransaction = getTenantModel(
            tenantConnection,
            "FinanceTransaction",
            financeTransactionSchema
        );
        const totals = await FinanceTransaction.aggregate([
            { $match: { tenantId } },
            {
                $group: {
                    _id: "$type",
                    transactions: { $sum: 1 },
                    amount: { $sum: "$amount" },
                },
            },
        ]);
        if (metrics.FinanceTransaction) {
            metrics.FinanceTransaction.financialTotals = Object.fromEntries(
                totals.map(({ _id, transactions, amount }) => [
                    _id,
                    { transactions, amount },
                ])
            );
        }
    }

    return metrics;
};

const buildModuleInsights = async (tenantConnection, tenantId) => {
    const now = new Date();
    const month = now.getUTCMonth() + 1;
    const year = now.getUTCFullYear();
    const periodStart = monthStartUtc(now);

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    const Payroll = getTenantModel(tenantConnection, "Payroll", payrollSchema);
    const FinanceTransaction = getTenantModel(
        tenantConnection,
        "FinanceTransaction",
        financeTransactionSchema
    );
    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);
    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);
    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const Attendance = getTenantModel(tenantConnection, "Attendance", attendanceSchema);
    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);

    const [
        departments,
        employeesByDepartment,
        payrollThisMonth,
        financeThisMonth,
        projectStatus,
        taskStatus,
        inventoryStatus,
        customerTotal,
        recruitmentStatus,
        attendanceThisMonth,
        leavePending,
    ] = await Promise.all([
        Department.find({ tenantId }).select("_id name isActive").lean(),
        Employee.aggregate([
            { $match: { tenantId } },
            { $group: { _id: "$departmentId", count: { $sum: 1 }, active: {
                $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
            } } },
        ]),
        Payroll.aggregate([
            { $match: { tenantId, month, year } },
            {
                $group: {
                    _id: "$status",
                    records: { $sum: 1 },
                    netSalary: { $sum: "$netSalary" },
                    basicSalary: { $sum: "$basicSalary" },
                },
            },
        ]),
        FinanceTransaction.aggregate([
            { $match: { tenantId, transactionDate: { $gte: periodStart } } },
            {
                $group: {
                    _id: "$type",
                    transactions: { $sum: 1 },
                    amount: { $sum: "$amount" },
                },
            },
        ]),
        Project.aggregate([
            { $match: { tenantId } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Task.aggregate([
            { $match: { tenantId } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Product.aggregate([
            { $match: { tenantId } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Customer.countDocuments({ tenantId }),
        Application.aggregate([
            { $match: { tenantId } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Attendance.countDocuments({
            tenantId,
            date: { $gte: periodStart },
        }),
        Leave.countDocuments({ tenantId, status: "pending" }),
    ]);

    const departmentNameById = Object.fromEntries(
        departments.map((dept) => [String(dept._id), dept.name])
    );

    return {
        period: {
            label: "current_utc_month",
            month,
            year,
            periodStart: periodStart.toISOString(),
        },
        modules: {
            workforce: {
                employeesByDepartment: employeesByDepartment.map((row) => ({
                    departmentId: row._id,
                    departmentName: departmentNameById[String(row._id)] || "Unknown",
                    employees: row.count,
                    active: row.active,
                })),
                departments: departments.map(({ _id, name, isActive }) => ({
                    id: _id,
                    name,
                    isActive,
                })),
            },
            payroll: {
                thisMonth: {
                    month,
                    year,
                    byStatus: Object.fromEntries(
                        payrollThisMonth.map(({ _id, records, netSalary, basicSalary }) => [
                            _id,
                            { records, netSalary, basicSalary },
                        ])
                    ),
                    totalNetSalary: payrollThisMonth.reduce((sum, row) => sum + (row.netSalary || 0), 0),
                    totalRecords: payrollThisMonth.reduce((sum, row) => sum + (row.records || 0), 0),
                },
            },
            finance: {
                thisMonth: Object.fromEntries(
                    financeThisMonth.map(({ _id, transactions, amount }) => [
                        _id,
                        { transactions, amount },
                    ])
                ),
            },
            operations: {
                projectsByStatus: Object.fromEntries(
                    projectStatus.filter((row) => row._id).map((row) => [row._id, row.count])
                ),
                tasksByStatus: Object.fromEntries(
                    taskStatus.filter((row) => row._id).map((row) => [row._id, row.count])
                ),
            },
            inventory: {
                productsByStatus: Object.fromEntries(
                    inventoryStatus.filter((row) => row._id).map((row) => [row._id, row.count])
                ),
            },
            crm: { customers: customerTotal },
            recruitment: {
                applicationsByStatus: Object.fromEntries(
                    recruitmentStatus.filter((row) => row._id).map((row) => [row._id, row.count])
                ),
            },
            attendance: { recordsThisMonth: attendanceThisMonth },
            leave: { pendingRequests: leavePending },
        },
    };
};

const findEntityMatches = async (tenantConnection, tenantId, query) => {
    const ignoredWords = new Set([
        "a", "an", "and", "are", "find", "for", "get", "in", "is", "me",
        "of", "please", "show", "the", "to", "what", "which", "who", "how",
        "many", "total", "this", "month", "year",
    ]);
    const terms = query.match(/[\p{L}\p{N}_-]+/gu)
        ?.filter((word) => word.length > 1 && !ignoredWords.has(word.toLowerCase()))
        .slice(0, 10);
    const searchTerms = terms?.length ? terms : [query.trim()];
    const regex = new RegExp(
        searchTerms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
        "i"
    );

    const User = getTenantModel(tenantConnection, "User", userSchema);
    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    const matchingUsers = await User.find({
        tenantId,
        $or: [{ firstName: regex }, { lastName: regex }],
    }).select("_id firstName lastName").limit(20).lean();

    const [employees, projects, tasks, customers, departments] = await Promise.all([
        getTenantModel(tenantConnection, "Employee", employeeSchema)
            .find({
                tenantId,
                $or: [
                    { employeeCode: regex },
                    { userId: { $in: matchingUsers.map(({ _id }) => _id) } },
                ],
            })
            .select("_id employeeCode status departmentId")
            .limit(10)
            .lean(),
        getTenantModel(tenantConnection, "Project", projectSchema)
            .find({ tenantId, name: regex })
            .select("_id name status")
            .limit(10)
            .lean(),
        getTenantModel(tenantConnection, "Task", taskSchema)
            .find({ tenantId, title: regex })
            .select("_id title status")
            .limit(10)
            .lean(),
        getTenantModel(tenantConnection, "Customer", customerSchema)
            .find({
                tenantId,
                $or: [{ name: regex }, { company: regex }],
            })
            .select("_id name company")
            .limit(10)
            .lean(),
        Department.find({ tenantId, name: regex }).select("_id name isActive").limit(10).lean(),
    ]);

    return {
        employees: employees.map(({ _id, employeeCode, status, departmentId }) => ({
            id: _id,
            employeeCode,
            status,
            departmentId,
        })),
        projects: projects.map(({ _id, name, status }) => ({ id: _id, name, status })),
        tasks: tasks.map(({ _id, title, status }) => ({ id: _id, title, status })),
        customers: customers.map(({ _id, name, company }) => ({ id: _id, name, company })),
        departments: departments.map(({ _id, name, isActive }) => ({ id: _id, name, isActive })),
        peopleNameHints: matchingUsers.map(({ firstName, lastName }) => `${firstName} ${lastName}`.trim()),
    };
};

const createAiService = ({ generateText = createOpenAiClient() } = {}) => ({
    async chat({
        tenantConnection,
        tenantId,
        message,
        context = "general",
        history = [],
    }) {
        const [metrics, moduleInsights, searchMatches] = await Promise.all([
            buildMetrics(tenantConnection, tenantId),
            buildModuleInsights(tenantConnection, tenantId),
            findEntityMatches(tenantConnection, tenantId, message),
        ]);

        const recentHistory = Array.isArray(history)
            ? history
                .filter((turn) => turn?.role && turn?.content)
                .slice(-8)
                .map(({ role, content }) => ({
                    role: role === "assistant" ? "assistant" : "user",
                    content: String(content).slice(0, 2000),
                }))
            : [];

        const answer = await generateText({
            system: CHAT_SYSTEM_PROMPT,
            user: JSON.stringify({
                question: message,
                context,
                history: recentHistory,
                period: moduleInsights.period,
                modules: moduleInsights.modules,
                metrics,
                searchMatches,
            }),
        });

        return {
            response: answer,
            sources: [
                ...Object.keys(metrics),
                "DepartmentHeadcount",
                "PayrollThisMonth",
                "FinanceThisMonth",
                "EntitySearch",
            ],
            suggestions: [],
        };
    },

    async generateReport({ tenantConnection, tenantId, reportType, prompt }) {
        const [metrics, moduleInsights] = await Promise.all([
            buildMetrics(tenantConnection, tenantId, reportType),
            buildModuleInsights(tenantConnection, tenantId),
        ]);

        const report = await generateText({
            system: "Generate a concise ERP module report using only the supplied aggregate metrics and module insights. Do not invent values or personal data. Clearly state when counts are zero or a conclusion cannot be drawn.",
            user: JSON.stringify({
                reportType,
                request: prompt || "",
                metrics,
                modules: moduleInsights.modules,
                period: moduleInsights.period,
            }),
        });

        return { reportType, report, metrics };
    },

    async generateEmail({ purpose, keyPoints, tone }) {
        const email = await generateText({
            system: "Write a professional business email using only the supplied purpose and key points. Do not add unsupported facts.",
            user: JSON.stringify({ purpose, keyPoints, tone }),
        });
        return { email };
    },

    async screenResume({ resumeText, jobDescription }) {
        const result = await generateText({
            system: "Screen the supplied resume against the job description. Ignore personal identifiers and protected characteristics. Return a concise assessment with a numeric 0-100 skills-and-experience match score, matching qualifications, gaps, and a clear note that a human must make the hiring decision. Do not infer protected traits.",
            user: JSON.stringify({ resumeText, jobDescription }),
        });
        // `assessment` is canonical; `evaluation` kept for older frontend clients.
        return { assessment: result, evaluation: result };
    },

    async analytics({ tenantConnection, tenantId }) {
        const cached = getCachedAnalytics(tenantId);
        const cacheAgeMs = cached?.aggregatedAt
            ? Date.now() - new Date(cached.aggregatedAt).getTime()
            : Number.POSITIVE_INFINITY;
        if (!cached || cacheAgeMs > 15 * 60 * 1000) {
            enqueueAiAnalytics({ tenantId }).catch(() => {});
        }

        const metrics = cached
            ? {
                Employee: {
                    total: cached.workforce?.totalEmployees || 0,
                    byStatus: { active: cached.workforce?.activeEmployees || 0 },
                },
                Attendance: { total: cached.workforce?.totalAttendanceRecords || 0 },
                Leave: { total: cached.workforce?.pendingLeaves || 0, byStatus: { pending: cached.workforce?.pendingLeaves || 0 } },
                Payroll: { total: cached.workforce?.totalPayrolls || 0 },
                Project: { total: cached.operations?.activeProjects || 0, byStatus: { in_progress: cached.operations?.activeProjects || 0 } },
                Task: {
                    total: (cached.operations?.completedTasks || 0) + (cached.operations?.pendingTasks || 0),
                    byStatus: {
                        done: cached.operations?.completedTasks || 0,
                        pending: cached.operations?.pendingTasks || 0,
                    },
                },
                FinanceTransaction: {
                    total: Object.values(cached.finance || {}).reduce((sum, item) => sum + (item.count || 0), 0),
                    financialTotals: Object.fromEntries(
                        Object.entries(cached.finance || {}).map(([type, item]) => [
                            type,
                            { transactions: item.count || 0, amount: item.amount || 0 },
                        ])
                    ),
                },
                _cache: { hit: true, aggregatedAt: cached.aggregatedAt },
            }
            : await buildMetrics(tenantConnection, tenantId);

        const insights = await generateText({
            system: "Summarize the supplied tenant ERP aggregate metrics. State only supported observations, call out data gaps, and avoid personal data.",
            user: JSON.stringify({ metrics }),
        });
        return { insights, metrics, cacheHit: Boolean(cached) };
    },

    async search({ tenantConnection, tenantId, query }) {
        if (!tenantConnection || !tenantId) {
            throw new AppError("Tenant context is required for AI search", 401, "UNAUTHORIZED");
        }

        const matches = await findEntityMatches(tenantConnection, tenantId, query);
        const response = await generateText({
            system: "Summarize the search results succinctly. Do not speculate beyond the supplied document fragments.",
            user: JSON.stringify({ query, matches }),
        });

        return {
            query,
            response,
            matches: {
                employees: matches.employees,
                projects: matches.projects,
                tasks: matches.tasks,
                customers: matches.customers,
                departments: matches.departments,
            },
        };
    },
});

export { createAiService };
export default createAiService();
