import refreshAccessToken from "../services/refreshTokenService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const refreshTokenController = async (req, res) => {
    const result = await refreshAccessToken(req.body);

    return sendSuccess(res, {
        statusCode: 200,
        message: "Access token refreshed successfully",
        data: result,
    });
};

export default refreshTokenController;