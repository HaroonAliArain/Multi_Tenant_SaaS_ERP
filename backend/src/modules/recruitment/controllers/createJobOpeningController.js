import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createJobOpeningService from "../services/createJobOpeningService.js";

const createJobOpeningController = asyncHandler(async (req, res) => {
    const jobOpening = await createJobOpeningService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        title: req.body.title,
        departmentId: req.body.departmentId,
        designationId: req.body.designationId,
        description: req.body.description,
        requirements: req.body.requirements,
        employmentType: req.body.employmentType,
        location: req.body.location,
        salaryMin: req.body.salaryMin,
        salaryMax: req.body.salaryMax,
        vacancies: req.body.vacancies,
        status: req.body.status,
        applicationDeadline: req.body.applicationDeadline,
        createdBy: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Job opening created successfully",
        data: jobOpening,
    });
});

export default createJobOpeningController;