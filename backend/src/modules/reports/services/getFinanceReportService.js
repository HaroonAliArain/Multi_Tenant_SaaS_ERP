import getTenantModel from "../../../core/utils/getTenantModel.js";

import { financeTransactionSchema } from "../../finance/models/financeTransactionModel.js";

const getFinanceReportService = async ({
    tenantId, tenantConnection, startDate, endDate, type, category, status, paymentMethod
}) => {
    const FinanceTransaction = getTenantModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);

    const filter = { tenantId };

    if (type !== undefined) {
        filter.type = type;
    }

    if (category !== undefined) {
        filter.category = category;
    }

    if (status !== undefined) {
        filter.status = status;
    }

    if (paymentMethod !== undefined) {
        filter.paymentMethod = paymentMethod;
    }

    if (startDate !== undefined || endDate !== undefined) {
        filter.transactionDate = {};

        if (startDate !== undefined) {
            filter.transactionDate.$gte = new Date(startDate);
        }

        if (endDate !== undefined) {
            filter.transactionDate.$lte = new Date(endDate);
        }
    }

    const transactions = await FinanceTransaction.find(filter)
        .sort({ transactionDate: 1 })
        .lean();

    const summary = {
        totalTransactions: transactions.length,
        incomeTransactions: 0,
        expenseTransactions: 0,
        totalIncome: 0,
        totalExpenses: 0,
        netBalance: 0,
        pending: 0,
        completed: 0,
        cancelled: 0,
    };

    const categoryTotals = {};
    const paymentMethodTotals = {};

    transactions.forEach((transaction) => {
        if (transaction.type === "income") {
            summary.incomeTransactions += 1;
            summary.totalIncome += transaction.amount || 0;
        }

        if (transaction.type === "expense") {
            summary.expenseTransactions += 1;
            summary.totalExpenses += transaction.amount || 0;
        }

        if (transaction.status === "pending") {
            summary.pending += 1;
        }

        if (transaction.status === "completed") {
            summary.completed += 1;
        }

        if (transaction.status === "cancelled") {
            summary.cancelled += 1;
        }

        if (!categoryTotals[transaction.category]) {
            categoryTotals[transaction.category] = 0;
        }

        categoryTotals[transaction.category] += transaction.amount || 0;

        if (!paymentMethodTotals[transaction.paymentMethod]) {
            paymentMethodTotals[transaction.paymentMethod] = 0;
        }

        paymentMethodTotals[transaction.paymentMethod] += transaction.amount || 0;
    });

    summary.netBalance = summary.totalIncome - summary.totalExpenses;

    return {
        filters: {
            startDate: startDate || null,
            endDate: endDate || null,
            type: type || null,
            category: category || null,
            status: status || null,
            paymentMethod: paymentMethod || null,
        },
        summary,
        categoryTotals,
        paymentMethodTotals,
        records: transactions,
    };
};

export default getFinanceReportService;