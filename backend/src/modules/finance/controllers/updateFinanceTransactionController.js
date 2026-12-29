import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateFinanceTransactionService from "../services/updateFinanceTransactionService.js";

const updateFinanceTransactionController = asyncHandler(async (req, res) => {
    const transaction = await updateFinanceTransactionService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        transactionId: req.params.id,
        updateData: req.body,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Finance transaction updated successfully",
        data: transaction,
    });
});

export default updateFinanceTransactionController;