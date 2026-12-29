import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getUserService from "../services/getUserService.js";

const getUserController = asyncHandler(
    async (req, res) => {
        const user = await getUserService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            userId: req.params.id,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "User retrieved successfully",
            data: user,
        });
    }
);

export default getUserController;