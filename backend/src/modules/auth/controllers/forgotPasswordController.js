import forgotPassword from "../services/forgotPasswordService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const forgotPasswordController = async (req, res) => {
    const result = await forgotPassword({
        ...req.body,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: result.message,
        data: result.resetToken ? { resetToken: result.resetToken } : null
    });
};

export default forgotPasswordController;