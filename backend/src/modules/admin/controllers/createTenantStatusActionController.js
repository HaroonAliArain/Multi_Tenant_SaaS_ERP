import updateTenantStatus from "../services/updateTenantStatusService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const createTenantStatusActionController = (status) => async (req, res) => {
    const tenant = await updateTenantStatus(req.params.tenantId, status, req.user);
    return sendSuccess(res, {
        message: `Tenant ${status === "active" ? "activated" : "deactivated"} successfully`,
        data: tenant,
    });
};

export default createTenantStatusActionController;
