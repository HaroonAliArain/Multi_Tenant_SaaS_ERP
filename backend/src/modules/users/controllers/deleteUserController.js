import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteUserService from "../services/deleteUserService.js";

const deleteUserController = asyncHandler(
    async (req, res) => {
        const result = await deleteUserService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            userId: req.params.id,
            currentUserId: req.user.userId,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "User deleted successfully",
            data: result,
        });
    }
);

export default deleteUserController;