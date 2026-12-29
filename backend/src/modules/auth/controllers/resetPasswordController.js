import resetPassword from "../services/resetPasswordService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const resetPasswordController = async (req, res) => {
    const result = await resetPassword({
        ...req.body,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Password reset successfully",
        data: result,
    });
};

export default resetPasswordController;