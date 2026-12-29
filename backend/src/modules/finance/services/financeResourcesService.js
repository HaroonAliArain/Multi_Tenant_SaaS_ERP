import mongoose from "mongoose";
import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { isMailerConfigured } from "../../../config/mailer.js";
import { enqueueNotificationEmails } from "../../../jobs/queueProducers.js";
import { invoiceSchema } from "../models/invoiceModel.js";
import { expenseSchema } from "../models/expenseModel.js";
import { financeTransactionSchema } from "../models/financeTransactionModel.js";

const scopedModel = (connection, modelName, schema) => getTenantModel(connection, modelName, schema);
const invalid = () => new AppError("Invalid resource ID", 400, "VALIDATION_ERROR");
const notFound = () => new AppError("Finance resource not found", 404, "NOT_FOUND");
const ensureId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) throw invalid();
};
const ensureTenantResource = async (Model, tenantId, id) => {
    ensureId(id);
    const resource = await Model.findOne({ _id: id, tenantId });
    if (!resource) throw notFound();
    return resource;
};
const calculateInvoice = (items, tax = 0) => {
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    return { subtotal, tax, total: subtotal + tax };
};

export const createInvoice = async ({ tenantId, tenantConnection, createdBy, ...data }) => {
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const amounts = calculateInvoice(data.items, data.tax || 0);
    try {
        return await Invoice.create({ ...data, ...amounts, tenantId, createdBy, status: "draft" });
    } catch (error) {
        if (error.code === 11000) throw new AppError("Invoice number already exists", 409, "CONFLICT");
        throw error;
    }
};

export const listInvoices = async ({ tenantId, tenantConnection, page = 1, limit = 20, startDate, endDate }) => {
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const filter = { tenantId };
    if (startDate || endDate) {
        filter.issueDate = {};
        if (startDate) filter.issueDate.$gte = new Date(startDate);
        if (endDate) filter.issueDate.$lte = new Date(endDate);
    }
    const [items, total] = await Promise.all([
        Invoice.find(filter).sort({ issueDate: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        Invoice.countDocuments(filter),
    ]);
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

export const getInvoice = async ({ tenantId, tenantConnection, id }) =>
    ensureTenantResource(scopedModel(tenantConnection, "Invoice", invoiceSchema), tenantId, id);

export const updateInvoice = async ({ tenantId, tenantConnection, id, ...data }) => {
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const invoice = await ensureTenantResource(Invoice, tenantId, id);
    if (invoice.status === "paid" || invoice.status === "cancelled") {
        throw new AppError("Paid or cancelled invoices cannot be edited", 409, "INVALID_STATE");
    }
    const items = data.items || invoice.items;
    const amounts = calculateInvoice(items, data.tax ?? invoice.tax);
    const issueDate = data.issueDate || invoice.issueDate;
    const dueDate = data.dueDate || invoice.dueDate;
    if (new Date(dueDate) < new Date(issueDate)) {
        throw new AppError("Due date must not precede issue date", 400, "VALIDATION_ERROR");
    }
    Object.assign(invoice, data, amounts);
    return invoice.save();
};

export const deleteInvoice = async ({ tenantId, tenantConnection, id }) => {
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const invoice = await ensureTenantResource(Invoice, tenantId, id);
    if (invoice.status === "paid") throw new AppError("Paid invoices cannot be deleted", 409, "INVALID_STATE");
    await invoice.deleteOne();
    return { id: invoice._id };
};

export const sendInvoice = async ({
    tenantId,
    tenantConnection,
    id,
    mailerConfigured = isMailerConfigured,
    enqueueEmails = enqueueNotificationEmails,
}) => {
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const invoice = await ensureTenantResource(Invoice, tenantId, id);
    if (invoice.status === "paid" || invoice.status === "cancelled") {
        throw new AppError("This invoice cannot be sent", 409, "INVALID_STATE");
    }
    if (!mailerConfigured()) throw new AppError("Invoice email delivery is not configured", 503, "EMAIL_NOT_CONFIGURED");
    await enqueueEmails({
        emails: [{
            to: invoice.customerEmail,
            subject: `Invoice ${invoice.invoiceNumber}`,
            text: `Invoice ${invoice.invoiceNumber} for ${invoice.currency} ${invoice.total} is due on ${new Date(invoice.dueDate).toLocaleDateString()}.`,
        }],
    });
    invoice.status = "sent";
    invoice.sentAt = new Date();
    await invoice.save();
    return invoice;
};

export const markInvoicePaid = async ({ tenantId, tenantConnection, id }) => {
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const invoice = await ensureTenantResource(Invoice, tenantId, id);
    if (invoice.status === "cancelled") throw new AppError("Cancelled invoices cannot be marked paid", 409, "INVALID_STATE");
    invoice.status = "paid";
    invoice.paidAt = new Date();
    return invoice.save();
};

export const createExpense = async ({ tenantId, tenantConnection, createdBy, ...data }) => {
    const Expense = scopedModel(tenantConnection, "Expense", expenseSchema);
    return Expense.create({ ...data, tenantId, createdBy });
};

export const listExpenses = async ({ tenantId, tenantConnection, page = 1, limit = 20, startDate, endDate }) => {
    const Expense = scopedModel(tenantConnection, "Expense", expenseSchema);
    const filter = { tenantId };
    if (startDate || endDate) {
        filter.expenseDate = {};
        if (startDate) filter.expenseDate.$gte = new Date(startDate);
        if (endDate) filter.expenseDate.$lte = new Date(endDate);
    }
    const [items, total] = await Promise.all([
        Expense.find(filter).sort({ expenseDate: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        Expense.countDocuments(filter),
    ]);
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

export const getExpense = async ({ tenantId, tenantConnection, id }) =>
    ensureTenantResource(scopedModel(tenantConnection, "Expense", expenseSchema), tenantId, id);

export const updateExpense = async ({ tenantId, tenantConnection, id, ...data }) => {
    const Expense = scopedModel(tenantConnection, "Expense", expenseSchema);
    const expense = await ensureTenantResource(Expense, tenantId, id);
    Object.assign(expense, data);
    return expense.save();
};

export const deleteExpense = async ({ tenantId, tenantConnection, id }) => {
    const Expense = scopedModel(tenantConnection, "Expense", expenseSchema);
    const expense = await ensureTenantResource(Expense, tenantId, id);
    await expense.deleteOne();
    return { id: expense._id };
};

export const getFinanceSummary = async ({ tenantId, tenantConnection, startDate, endDate }) => {
    const Transaction = scopedModel(tenantConnection, "FinanceTransaction", financeTransactionSchema);
    const Expense = scopedModel(tenantConnection, "Expense", expenseSchema);
    const Invoice = scopedModel(tenantConnection, "Invoice", invoiceSchema);
    const dateFilter = {};
    if (startDate || endDate) {
        dateFilter.transactionDate = {};
        if (startDate) dateFilter.transactionDate.$gte = new Date(startDate);
        if (endDate) dateFilter.transactionDate.$lte = new Date(endDate);
    }
    const expenseFilter = { tenantId };
    if (startDate || endDate) {
        expenseFilter.expenseDate = {};
        if (startDate) expenseFilter.expenseDate.$gte = new Date(startDate);
        if (endDate) expenseFilter.expenseDate.$lte = new Date(endDate);
    }
    const invoiceFilter = { tenantId };
    if (startDate || endDate) {
        invoiceFilter.issueDate = {};
        if (startDate) invoiceFilter.issueDate.$gte = new Date(startDate);
        if (endDate) invoiceFilter.issueDate.$lte = new Date(endDate);
    }
    const [transactions, expenses, invoices] = await Promise.all([
        Transaction.find({ tenantId, ...dateFilter }).lean(),
        Expense.find(expenseFilter).lean(),
        Invoice.find(invoiceFilter).lean(),
    ]);
    const income = transactions.filter((x) => x.type === "income" && x.status === "completed").reduce((sum, x) => sum + x.amount, 0);
    const transactionExpenses = transactions.filter((x) => x.type === "expense" && x.status === "completed").reduce((sum, x) => sum + x.amount, 0);
    const expenseTotal = expenses.filter((x) => x.status === "paid").reduce((sum, x) => sum + x.amount, 0);
    return {
        income,
        expenses: transactionExpenses + expenseTotal,
        net: income - transactionExpenses - expenseTotal,
        invoiceCount: invoices.length,
        invoiced: invoices.reduce((sum, x) => sum + x.total, 0),
        outstandingInvoices: invoices.filter((x) => ["draft", "sent", "overdue"].includes(x.status)).reduce((sum, x) => sum + x.total, 0),
        filters: { startDate: startDate || null, endDate: endDate || null },
    };
};

export const getFinanceResourceReport = async ({ tenantId, tenantConnection, startDate, endDate, page = 1, limit = 20 }) => {
    const [summary, expenseResult, invoiceResult] = await Promise.all([
        getFinanceSummary({ tenantId, tenantConnection, startDate, endDate }),
        listExpenses({ tenantId, tenantConnection, page, limit, startDate, endDate }),
        listInvoices({ tenantId, tenantConnection, page, limit, startDate, endDate }),
    ]);
    return { summary, expenses: expenseResult, invoices: invoiceResult };
};
