import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteLeaveService from "../services/deleteLeaveService.js";

const deleteLeaveController = asyncHandler(async (req, res) => {
    await deleteLeaveService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        leaveId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Leave deleted successfully",
        data: null,
    });
}
);

export default deleteLeaveController;