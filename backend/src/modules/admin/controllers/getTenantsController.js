import getTenants from "../services/getTenantsService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getTenantsController = async (req, res) => {
    const result = await getTenants();

    return sendSuccess(res, {
        statusCode: 200,
        message: "Tenants fetched successfully",
        data: result,
    });
};

export default getTenantsController;