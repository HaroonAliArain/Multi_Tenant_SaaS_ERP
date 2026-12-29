import logoutUser from "../services/logoutService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const logoutController = async (req, res) => {
    const result = await logoutUser({
        refreshToken: req.body.refreshToken,
        userId: req.user.userId,
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Logout successful",
        data: result,
    });
};

export default logoutController;