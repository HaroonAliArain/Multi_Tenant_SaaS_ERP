import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { employeeSchema } from "../../employees/models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const getEmployeeReportService = async ({
    tenantId, tenantConnection, departmentId, designationId, employmentType, salaryType, status
}) => {
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    const filter = { tenantId };

    if (departmentId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(departmentId)) {
            throw new AppError(
                "Invalid department ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.departmentId = departmentId;
    }

    if (designationId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(designationId)) {
            throw new AppError(
                "Invalid designation ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.designationId = designationId;
    }

    if (employmentType !== undefined) {
        const allowedEmploymentTypes = ["full_time", "part_time", "contract"];

        if (!allowedEmploymentTypes.includes(employmentType)) {
            throw new AppError(
                "Invalid employment type",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.employmentType = employmentType;
    }

    if (salaryType !== undefined) {
        const allowedSalaryTypes = ["monthly", "hourly"];

        if (!allowedSalaryTypes.includes(salaryType)) {
            throw new AppError(
                "Invalid salary type",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.salaryType = salaryType;
    }

    if (status !== undefined) {
        const allowedStatuses = ["active", "inactive", "terminated"];

        if (!allowedStatuses.includes(status)) {
            throw new AppError(
                "Invalid employee status",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.status = status;
    }

    const employeeRecords = await Employee.find(filter)
        .sort({ joiningDate: 1 })
        .lean();

    const summary = {
        totalEmployees: employeeRecords.length,
        active: 0,
        inactive: 0,
        terminated: 0,
        fullTime: 0,
        partTime: 0,
        contract: 0,
        monthly: 0,
        hourly: 0,
        totalSalary: 0,
    };

    employeeRecords.forEach((record) => {
        if (record.status === "active") {
            summary.active += 1;
        }

        if (record.status === "inactive") {
            summary.inactive += 1;
        }

        if (record.status === "terminated") {
            summary.terminated += 1;
        }

        if (record.employmentType === "full_time") {
            summary.fullTime += 1;
        }

        if (record.employmentType === "part_time") {
            summary.partTime += 1;
        }

        if (record.employmentType === "contract") {
            summary.contract += 1;
        }

        if (record.salaryType === "monthly") {
            summary.monthly += 1;
        }

        if (record.salaryType === "hourly") {
            summary.hourly += 1;
        }

        summary.totalSalary += record.salary || 0;
    });

    return {
        filters: {
            departmentId: departmentId || null,
            designationId: designationId || null,
            employmentType: employmentType || null,
            salaryType: salaryType || null,
            status: status || null,
        },
        summary,
        records: employeeRecords,
    };
};

export default getEmployeeReportService;