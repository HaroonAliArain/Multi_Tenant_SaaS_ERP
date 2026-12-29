import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteFinanceTransactionService from "../services/deleteFinanceTransactionService.js";

const deleteFinanceTransactionController = asyncHandler(async (req, res) => {
    const transaction = await deleteFinanceTransactionService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        transactionId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Finance transaction deleted successfully",
        data: transaction,
    });
});

export default deleteFinanceTransactionController;