import adminLogin from "../services/adminLoginService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const adminLoginController = async (req, res) => {
    const result = await adminLogin(req.body);

    return sendSuccess(res, {
        statusCode: 200,
        message: result.challengeToken ? "Multi-factor authentication required" : "Admin login successful",
        data: result,
    });
};

export default adminLoginController;