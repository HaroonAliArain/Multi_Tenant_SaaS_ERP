import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { taskSchema } from "../models/taskModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";

const logTaskTimeService = async ({
    tenantId, tenantConnection, taskId, userId, role, hours, date, description,
}) => {
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
        throw new AppError("Invalid task ID", 400, "VALIDATION_ERROR");
    }

    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    const task = await Task.findOne({ _id: taskId, tenantId });

    if (!task) {
        throw new AppError("Task not found", 404, "NOT_FOUND");
    }

    const filter = { _id: taskId, tenantId };
    let employeeId = null;
    let employeeName = "";

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    if (mongoose.Types.ObjectId.isValid(userId)) {
        if (Employee && typeof Employee.findOne === "function") {
            const emp = await Employee.findOne({ tenantId, userId });
            if (emp) {
                employeeId = emp._id;
            }
        }

        try {
            const User = getTenantModel(tenantConnection, "User", userSchema);
            if (User && typeof User.findOne === "function") {
                const usr = await User.findOne({ tenantId, _id: userId });
                if (usr) {
                    employeeName = `${usr.firstName || ""} ${usr.lastName || ""}`.trim();
                }
            }
        } catch {
            // Ignore mock connection missing User model
        }
    }

    if (role !== "project_manager") {
        if (!employeeId || task.assigneeId?.toString() !== employeeId.toString()) {
            throw new AppError("You can only log time on tasks assigned to you", 403, "FORBIDDEN");
        }

        filter.assigneeId = employeeId;
    }

    const updateData = { $inc: { loggedHours: hours } };

    if (Array.isArray(task.timeLogs) || description !== undefined || date !== undefined) {
        updateData.$push = {
            timeLogs: {
                userId,
                employeeId: employeeId || task.assigneeId,
                employeeName,
                hours,
                date: date ? new Date(date) : new Date(),
                description: description || "",
                createdAt: new Date(),
            },
        };
    }

    const updatedTask = await Task.findOneAndUpdate(
        filter,
        updateData,
        { new: true, runValidators: true }
    );

    if (!updatedTask) {
        throw new AppError("Task not found or no longer assigned to you", 404, "NOT_FOUND");
    }

    return updatedTask;
};

const getTaskTimeLogsService = async ({
    tenantId, tenantConnection, taskId,
}) => {
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
        throw new AppError("Invalid task ID", 400, "VALIDATION_ERROR");
    }

    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    const task = await Task.findOne({ _id: taskId, tenantId }).lean();

    if (!task) {
        throw new AppError("Task not found", 404, "NOT_FOUND");
    }

    return {
        taskId: task._id,
        title: task.title,
        loggedHours: task.loggedHours || 0,
        timeLogs: task.timeLogs || [],
    };
};

export {
    logTaskTimeService,
    getTaskTimeLogsService,
};
export default logTaskTimeService;
