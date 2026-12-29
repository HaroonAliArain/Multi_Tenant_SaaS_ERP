import updateTenantStatus from "../services/updateTenantStatusService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const updateTenantStatusController = async (req, res) => {
    const result = await updateTenantStatus(
        req.params.tenantId,
        req.body.status,
        req.user
    );

    return sendSuccess(res, {
        statusCode: 200,
        message: "Tenant status updated successfully",
        data: result,
    });
};

export default updateTenantStatusController;
