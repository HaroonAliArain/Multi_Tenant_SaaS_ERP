import getAdminDashboard from "../services/getAdminDashboardService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getAdminDashboardController = async (req, res) => {
    const result = await getAdminDashboard();

    return sendSuccess(res, {
        statusCode: 200,
        message: "Admin dashboard fetched successfully",
        data: result,
    });
};

export default getAdminDashboardController;