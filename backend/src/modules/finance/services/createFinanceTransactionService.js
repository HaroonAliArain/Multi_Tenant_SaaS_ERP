import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { financeTransactionSchema } from "../models/financeTransactionModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createFinanceTransactionService = async ({
    tenantId, tenantConnection, type, category, description, amount, currency, transactionDate, paymentMethod, reference, status, account, relatedEntity, notes, createdBy
}) => {
    const FinanceTransaction = getTenantModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    if (!mongoose.Types.ObjectId.isValid(createdBy)) {
        throw new AppError(
            "Invalid creator ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const user = await User.findOne({ _id: createdBy, tenantId });

    if (!user) {
        throw new AppError(
            "User not found",
            404,
            "NOT_FOUND"
        );
    }

    if (relatedEntity?.id) {
        if (!mongoose.Types.ObjectId.isValid(relatedEntity.id)) {
            throw new AppError(
                "Invalid related entity ID",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    const transaction = await FinanceTransaction.create({
        tenantId,
        type,
        category,
        description,
        amount,
        currency,
        transactionDate,
        paymentMethod,
        reference,
        status,
        account,
        relatedEntity,
        notes,
        createdBy,
    });

    await createNotificationService({
        tenantId,
        tenantConnection,
        userId: createdBy,
        title: "Finance Transaction Created",
        message: `Your ${type} transaction of ${currency} ${amount} has been created.`,
        type: "system",
        referenceId: transaction._id,
        referenceType: "FinanceTransaction"
    });

    return transaction;
};

export default createFinanceTransactionService;