import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createFinanceTransactionService from "../services/createFinanceTransactionService.js";

const createFinanceTransactionController = asyncHandler(async (req, res) => {
    const transaction = await createFinanceTransactionService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        type: req.body.type,
        category: req.body.category,
        description: req.body.description,
        amount: req.body.amount,
        currency: req.body.currency,
        transactionDate: req.body.transactionDate,
        paymentMethod: req.body.paymentMethod,
        reference: req.body.reference,
        status: req.body.status,
        account: req.body.account,
        relatedEntity: req.body.relatedEntity,
        notes: req.body.notes,
        createdBy: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Finance transaction created successfully",
        data: transaction,
    });
});

export default createFinanceTransactionController;