import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { projectSchema } from "../../projects/models/projectModel.js";

import AppError from "../../../core/errors/appError.js";

const getProjectReportService = async ({
    tenantId, tenantConnection, managerId, clientId, status, priority
}) => {
    const Project = getTenantModel(tenantConnection, "Project", projectSchema);

    const filter = { tenantId };

    if (managerId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(managerId)) {
            throw new AppError(
                "Invalid manager ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.managerId = managerId;
    }

    if (clientId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(clientId)) {
            throw new AppError(
                "Invalid client ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.clientId = clientId;
    }

    if (status !== undefined) {
        const allowedStatuses = ["planning", "active", "on_hold", "completed", "cancelled"];

        if (!allowedStatuses.includes(status)) {
            throw new AppError(
                "Invalid project status",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.status = status;
    }

    if (priority !== undefined) {
        const allowedPriorities = ["low", "medium", "high", "critical"];

        if (!allowedPriorities.includes(priority)) {
            throw new AppError(
                "Invalid project priority",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.priority = priority;
    }

    const projectRecords = await Project.find(filter)
        .sort({ startDate: 1 })
        .lean();

    const summary = {
        totalProjects: projectRecords.length,
        planning: 0,
        active: 0,
        onHold: 0,
        completed: 0,
        cancelled: 0,
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
        totalBudget: 0,
        averageProgress: 0,
    };

    let totalProgress = 0;

    projectRecords.forEach((record) => {
        if (record.status === "planning") {
            summary.planning += 1;
        }

        if (record.status === "active") {
            summary.active += 1;
        }

        if (record.status === "on_hold") {
            summary.onHold += 1;
        }

        if (record.status === "completed") {
            summary.completed += 1;
        }

        if (record.status === "cancelled") {
            summary.cancelled += 1;
        }

        if (record.priority === "low") {
            summary.low += 1;
        }

        if (record.priority === "medium") {
            summary.medium += 1;
        }

        if (record.priority === "high") {
            summary.high += 1;
        }

        if (record.priority === "critical") {
            summary.critical += 1;
        }

        summary.totalBudget += record.budget || 0;
        totalProgress += record.progress || 0;
    });

    if (projectRecords.length > 0) {
        summary.averageProgress =
            totalProgress / projectRecords.length;
    }

    return {
        filters: {
            managerId: managerId || null,
            clientId: clientId || null,
            status: status || null,
            priority: priority || null,
        },
        summary,
        records: projectRecords,
    };
};

export default getProjectReportService;