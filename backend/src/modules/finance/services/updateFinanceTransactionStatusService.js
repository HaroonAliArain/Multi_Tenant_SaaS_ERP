import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { financeTransactionSchema } from "../models/financeTransactionModel.js";
import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateFinanceTransactionStatusService = async ({
    tenantId, tenantConnection, transactionId, status 
}) => {
    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
        throw new AppError(
            "Invalid finance transaction ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const FinanceTransaction = getTenantModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);

    const transaction = await FinanceTransaction.findOne(
        { _id: transactionId, tenantId }
    );

    if (!transaction) {
        throw new AppError(
            "Finance transaction not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStatus = transaction.status;

    transaction.status = status;

    await transaction.save();

    if (oldStatus !== status) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: transaction.createdBy,
            title: "Finance Transaction Status Updated",
            message: `Your finance transaction status has been changed to ${status}.`,
            type: "system",
            referenceId: transaction._id,
            referenceType: "FinanceTransaction"
        });
    }

    return transaction;
};

export default updateFinanceTransactionStatusService;