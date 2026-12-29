import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { jobOpeningSchema } from "../models/jobOpeningModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";
import { designationSchema } from "../../designations/models/designationModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createJobOpeningService = async ({
    tenantId, tenantConnection, title, departmentId, designationId, description, requirements, employmentType, location, salaryMin, salaryMax, vacancies, status, applicationDeadline, createdBy
}) => {
    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);
    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    const Designation = getTenantModel(tenantConnection, "Designation", designationSchema);

    // Validate Department ID
    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
        throw new AppError(
            "Invalid department ID",
            400,
            "INVALID_DEPARTMENT_ID"
        );
    }

    // Validate Designation ID
    if (!mongoose.Types.ObjectId.isValid(designationId)) {
        throw new AppError(
            "Invalid designation ID",
            400,
            "INVALID_DESIGNATION_ID"
        );
    }

    // Check Department exists in the same tenant
    const department = await Department.findOne({ _id: departmentId, tenantId });

    if (!department) {
        throw new AppError(
            "Department not found",
            404,
            "DEPARTMENT_NOT_FOUND"
        );
    }

    // Check Designation exists in the same tenant
    const designation = await Designation.findOne({ _id: designationId, tenantId });

    if (!designation) {
        throw new AppError(
            "Designation not found",
            404,
            "DESIGNATION_NOT_FOUND"
        );
    }

    // Validate salary range
    if (salaryMin !== undefined && salaryMax !== undefined && salaryMin > salaryMax) {
        throw new AppError(
            "Minimum salary cannot be greater than maximum salary",
            400,
            "INVALID_SALARY_RANGE"
        );
    }

    // Validate application deadline
    if (applicationDeadline) {
        const deadline = new Date(applicationDeadline);

        if (Number.isNaN(deadline.getTime())) {
            throw new AppError(
                "Invalid application deadline",
                400,
                "INVALID_DEADLINE"
            );
        }

        if (deadline <= new Date()) {
            throw new AppError(
                "Application deadline must be in the future",
                400,
                "INVALID_DEADLINE"
            );
        }
    }

    // Create Job Opening
    const jobOpening = await JobOpening.create({
        tenantId,
        title,
        departmentId,
        designationId,
        description,
        requirements,
        employmentType,
        location,
        salaryMin,
        salaryMax,
        vacancies,
        status,
        applicationDeadline: applicationDeadline ? new Date(applicationDeadline) : undefined,
        createdBy,
    });

    await createNotificationService({
        tenantId,
        tenantConnection,
        userId: createdBy,
        title: "New Job Opening",
        message: `Job opening "${jobOpening.title}" has been created.`,
        type: "system",
        referenceId: jobOpening._id,
        referenceType: "JobOpening"
    });

    return jobOpening;
};

export default createJobOpeningService;