import getTenantModel from "../../../core/utils/getTenantModel.js";
import { financeTransactionSchema } from "../models/financeTransactionModel.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getFinanceTransactionsService = async ({
    tenantId,
    tenantConnection,
    page,
    limit,
    type,
    status,
    category,
    startDate,
    endDate,
    search,
}) => {
    const FinanceTransaction = getTenantModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);

    const filter = { tenantId };

    if (type) {
        filter.type = type;
    }

    if (status) {
        filter.status = status;
    }

    if (category) {
        filter.category = category;
    }

    if (startDate || endDate) {
        filter.transactionDate = {};
        if (startDate) {
            filter.transactionDate.$gte = new Date(startDate);
        }
        if (endDate) {
            filter.transactionDate.$lte = new Date(endDate);
        }
    }

    if (search && search.trim()) {
        const safeSearch = escapeRegex(search.trim());
        filter.$or = [
            { reference: { $regex: safeSearch, $options: "i" } },
            { description: { $regex: safeSearch, $options: "i" } },
            { category: { $regex: safeSearch, $options: "i" } },
        ];
    }

    const isPaginated = page !== undefined || limit !== undefined;
    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const skip = (currentPage - 1) * currentLimit;

    let query = FinanceTransaction.find(filter).sort({ transactionDate: -1, createdAt: -1 });

    if (isPaginated && typeof query.skip === "function" && typeof query.limit === "function") {
        query = query.skip(skip).limit(currentLimit);
    }

    const transactions = await query;

    if (isPaginated) {
        const total = FinanceTransaction.countDocuments
            ? await FinanceTransaction.countDocuments(filter)
            : transactions.length;

        return {
            transactions,
            pagination: {
                total,
                totalPages: Math.ceil(total / currentLimit) || 1,
                currentPage,
                limit: currentLimit,
            },
        };
    }

    return transactions;
};

export default getFinanceTransactionsService;
