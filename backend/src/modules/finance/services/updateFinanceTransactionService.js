import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { financeTransactionSchema } from "../models/financeTransactionModel.js";

const updateFinanceTransactionService = async ({
    tenantId, tenantConnection, transactionId, updateData
}) => {
    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
        throw new AppError(
            "Invalid finance transaction ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const FinanceTransaction = getTenantModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);

    if (updateData.relatedEntity?.id) {
        if (!mongoose.Types.ObjectId.isValid(updateData.relatedEntity.id)) {
            throw new AppError(
                "Invalid related entity ID",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    const transaction = await FinanceTransaction.findOneAndUpdate(
        { _id: transactionId, tenantId },
        { $set: updateData },
        { new: true, runValidators: true }
    );

    if (!transaction) {
        throw new AppError(
            "Finance transaction not found",
            404,
            "NOT_FOUND"
        );
    }

    return transaction;
};

export default updateFinanceTransactionService;