import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getFinanceTransactionService from "../services/getFinanceTransactionService.js";

const getFinanceTransactionController = asyncHandler(async (req, res) => {
    const transaction = await getFinanceTransactionService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        transactionId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Finance transaction fetched successfully",
        data: transaction,
    });
});

export default getFinanceTransactionController;