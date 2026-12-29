import updateTenantPlan from "../services/updateTenantPlanService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const updateTenantPlanController = async (req, res) => {
    const result = await updateTenantPlan(
        req.params.tenantId,
        req.body.plan,
        req.user
    );

    return sendSuccess(res, {
        statusCode: 200,
        message: "Tenant plan updated successfully",
        data: result,
    });
};

export default updateTenantPlanController;
