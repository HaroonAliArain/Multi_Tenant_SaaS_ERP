import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getFinanceTransactionsService from "../services/getFinanceTransactionsService.js";

const getFinanceTransactionsController = asyncHandler(async (req, res) => {
    const result = await getFinanceTransactionsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        page: req.query.page,
        limit: req.query.limit,
        type: req.query.type,
        status: req.query.status,
        category: req.query.category,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        search: req.query.search,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Finance transactions fetched successfully",
        data: result,
    });
});

export default getFinanceTransactionsController;
