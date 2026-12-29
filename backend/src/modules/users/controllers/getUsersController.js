import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getUsersService from "../services/getUsersService.js";

const getUsersController = asyncHandler(
    async (req, res) => {
        const result = await getUsersService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            page: req.query.page,
            limit: req.query.limit,
            search: req.query.search,
            role: req.query.role,
            isActive: req.query.isActive === undefined
                ? undefined : req.query.isActive === "true",
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "Users retrieved successfully",
            data: result,
        });
    }
);

export default getUsersController;