import getTenantModel from "../../../core/utils/getTenantModel.js";
import { taskSchema } from "../models/taskModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const getTasksService = async ({
    tenantId, tenantConnection, projectId, assigneeId, status, priority, userId, userRole,
}) => {
    const Task = getTenantModel(tenantConnection, "Task", taskSchema);

    const filter = { tenantId };

    if (projectId) {
        filter.projectId = projectId;
    }

    if (userRole === "employee") {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const employee = await Employee.findOne({ tenantId, userId }).select("_id").lean();
        if (!employee) {
            throw new AppError("Employee profile not found", 404, "NOT_FOUND");
        }
        filter.assigneeId = employee._id;
    } else if (assigneeId) {
        filter.assigneeId = assigneeId;
    }

    if (status) {
        filter.status = status;
    }

    if (priority) {
        filter.priority = priority;
    }

    const tasks = await Task.find(filter)
        .sort({ createdAt: -1 });

    return tasks;
};

export default getTasksService;