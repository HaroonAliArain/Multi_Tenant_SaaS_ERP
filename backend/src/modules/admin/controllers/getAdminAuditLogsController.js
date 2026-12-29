import { getAdminAuditLogs } from "../services/adminAuditLogService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const getAdminAuditLogsController = async (req, res) => {
    const result = await getAdminAuditLogs({
        page: req.query.page,
        limit: req.query.limit,
        action: req.query.action,
        targetId: req.query.targetId,
        targetType: req.query.targetType,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Admin audit logs retrieved successfully",
        data: result,
    });
};

export default getAdminAuditLogsController;
