import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { financeTransactionSchema } from "../models/financeTransactionModel.js";

const deleteFinanceTransactionService = async ({
    tenantId, tenantConnection, transactionId
}) => {
    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
        throw new AppError(
            "Invalid finance transaction ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const FinanceTransaction = getTenantModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);

    const transaction = await FinanceTransaction.findOneAndDelete({ _id: transactionId, tenantId }); 

    if (!transaction) {
        throw new AppError(
            "Finance transaction not found",
            404,
            "NOT_FOUND"
        );
    }

    return transaction;
};

export default deleteFinanceTransactionService;