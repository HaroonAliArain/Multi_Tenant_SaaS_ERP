import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateFinanceTransactionStatusService from "../services/updateFinanceTransactionStatusService.js";

const updateFinanceTransactionStatusController = asyncHandler(async (req, res) => {
    const transaction = await updateFinanceTransactionStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        transactionId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Finance transaction status updated successfully",
        data: transaction,
    });
}
);

export default updateFinanceTransactionStatusController;