import getTenant from "../services/getTenantService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getTenantController = async (req, res) => {
    const result = await getTenant(req.params.tenantId);

    return sendSuccess(res, {
        statusCode: 200,
        message: "Tenant fetched successfully",
        data: result,
    });
};

export default getTenantController;