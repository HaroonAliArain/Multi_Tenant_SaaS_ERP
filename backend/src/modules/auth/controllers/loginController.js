import loginUser from "../services/loginService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const loginController = async (req, res) => {
    const result = await loginUser({
        ...req.body,
        tenantConnection: req.tenantConnection,
    });

    if (result.user && req.tenant) {
        result.user.companyName = req.tenant.companyName;
        result.user.tenantName = req.tenant.companyName;
        result.user.plan = String(req.tenant.plan || "free").toLowerCase().split("-")[0];
    }

    return sendSuccess(res, {
        statusCode: 200,
        message: result.challengeToken ? "Multi-factor authentication required" : "Login successful",
        data: result,
    });
};

export default loginController;
