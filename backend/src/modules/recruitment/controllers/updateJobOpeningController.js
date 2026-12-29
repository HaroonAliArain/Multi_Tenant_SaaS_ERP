import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateJobOpeningService from "../services/updateJobOpeningService.js";

const updateJobOpeningController = asyncHandler(async (req, res) => {
    const jobOpening = await updateJobOpeningService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        jobOpeningId: req.params.id,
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
        applicationDeadline: req.body.applicationDeadline,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Job opening updated successfully",
        data: jobOpening,
    });
});

export default updateJobOpeningController;