import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateUserStatusService from "../services/updateUserStatusService.js";

const updateUserStatusController = asyncHandler(
    async (req, res) => {
        const user = await updateUserStatusService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            userId: req.params.id,
            isActive: req.body.isActive,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "User status updated successfully",
            data: user,
        });
    }
);

export default updateUserStatusController;