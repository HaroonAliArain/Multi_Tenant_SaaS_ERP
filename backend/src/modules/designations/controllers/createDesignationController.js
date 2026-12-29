import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createDesignationService from "../services/createDesignationService.js";

const createDesignationController = asyncHandler(async (req, res) => {
    const designation = await createDesignationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        title: req.body.title,
        departmentId: req.body.departmentId,
        level: req.body.level,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Designation created successfully",
        data: designation,
    });
}
);

export default createDesignationController;