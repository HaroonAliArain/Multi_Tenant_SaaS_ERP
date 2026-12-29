import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { jobOpeningSchema } from "../models/jobOpeningModel.js";

const updateJobOpeningService = async ({
    tenantId, tenantConnection, jobOpeningId, title, departmentId, designationId, description, requirements, employmentType, location, salaryMin, salaryMax, vacancies, applicationDeadline
}) => {
    if (!mongoose.Types.ObjectId.isValid(jobOpeningId)) {
        throw new AppError(
            "Invalid job opening ID",
            400,
            "INVALID_JOB_OPENING_ID"
        );
    }

    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const jobOpening = await JobOpening.findOne({ _id: jobOpeningId, tenantId });

    if (!jobOpening) {
        throw new AppError(
            "Job opening not found",
            404,
            "JOB_OPENING_NOT_FOUND"
        );
    }

    if (departmentId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(departmentId)) {
            throw new AppError(
                "Invalid department ID",
                400,
                "INVALID_DEPARTMENT_ID"
            );
        }

        const Department = tenantConnection.models.Department;

        const department = await Department.findOne({ _id: departmentId, tenantId });

        if (!department) {
            throw new AppError(
                "Department not found",
                404,
                "DEPARTMENT_NOT_FOUND"
            );
        }
    }

    if (designationId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(designationId)) {
            throw new AppError(
                "Invalid designation ID",
                400,
                "INVALID_DESIGNATION_ID"
            );
        }

        const Designation = tenantConnection.models.Designation;

        const designation = await Designation.findOne({ _id: designationId, tenantId });

        if (!designation) {
            throw new AppError(
                "Designation not found",
                404,
                "DESIGNATION_NOT_FOUND"
            );
        }
    }

    const finalSalaryMin = salaryMin !== undefined ? salaryMin : jobOpening.salaryMin;
    const finalSalaryMax = salaryMax !== undefined ? salaryMax : jobOpening.salaryMax;

    if (finalSalaryMin !== undefined && finalSalaryMax !== undefined && finalSalaryMin > finalSalaryMax) {
        throw new AppError(
            "Minimum salary cannot be greater than maximum salary",
            400,
            "INVALID_SALARY_RANGE"
        );
    }

    if (applicationDeadline !== undefined) {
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

    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (departmentId !== undefined) updateData.departmentId = departmentId;
    if (designationId !== undefined) updateData.designationId = designationId;
    if (description !== undefined) updateData.description = description;
    if (requirements !== undefined) updateData.requirements = requirements;
    if (employmentType !== undefined) updateData.employmentType = employmentType;
    if (location !== undefined) updateData.location = location;
    if (salaryMin !== undefined) updateData.salaryMin = salaryMin;
    if (salaryMax !== undefined) updateData.salaryMax = salaryMax;
    if (vacancies !== undefined) updateData.vacancies = vacancies;

    if (applicationDeadline !== undefined) {
        updateData.applicationDeadline = new Date(applicationDeadline);
    }

    const updatedJobOpening = await JobOpening.findOneAndUpdate(
        {  _id: jobOpeningId, tenantId },
        { $set: updateData },
        { new: true, runValidators: true }
    );

    return updatedJobOpening;
};

export default updateJobOpeningService;