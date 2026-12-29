import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateUserService from "../services/updateUserService.js";

const updateUserController = asyncHandler(
    async (req, res) => {
        const user = await updateUserService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            userId: req.params.id,
            updateData: req.body,
        });

        return sendSuccess(res, {
            statusCode: 200,
            message: "User updated successfully",
            data: user,
        });
    }
);

export default updateUserController;