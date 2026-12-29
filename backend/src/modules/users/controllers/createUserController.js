import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createUserService from "../services/createUserService.js";

const createUserController = asyncHandler(
    async (req, res) => {
        const user = await createUserService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            ...req.body,
        });

        return sendSuccess(res, {
            statusCode: 201,
            message: "User created successfully",
            data: user,
        });
    }
);

export default createUserController;