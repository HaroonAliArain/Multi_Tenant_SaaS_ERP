import registerUser from "../services/registerService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const registerController = async (req, res) => {
    const result = await registerUser({
        ...req.body,
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "User registered successfully",
        data: result,
    });
};

export default registerController;