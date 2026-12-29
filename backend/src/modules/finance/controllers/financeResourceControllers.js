import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import AppError from "../../../core/errors/appError.js";
import * as service from "../services/financeResourcesService.js";

const context = (req) => ({
    tenantId: req.user.tenantId,
    tenantConnection: req.tenantConnection,
});
const queryOptions = (query) => {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 20);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new AppError("Page must be positive and limit must be between 1 and 100", 400, "VALIDATION_ERROR");
    }
    const startDate = query.startDate;
    const endDate = query.endDate;
    if ((startDate && Number.isNaN(Date.parse(startDate))) || (endDate && Number.isNaN(Date.parse(endDate)))) {
        throw new AppError("Report dates must be valid", 400, "VALIDATION_ERROR");
    }
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
        throw new AppError("Start date must not follow end date", 400, "VALIDATION_ERROR");
    }
    return { page, limit, startDate, endDate };
};
const send = (handler, message, statusCode = 200) => asyncHandler(async (req, res) => {
    const data = await handler({
        ...context(req),
        ...req.body,
        ...req.params,
        ...(handler === service.createInvoice || handler === service.createExpense ? { createdBy: req.user.userId } : {}),
        ...(
            [service.listInvoices, service.listExpenses, service.getFinanceSummary, service.getFinanceResourceReport].includes(handler)
                ? queryOptions(req.query)
                : {}
        ),
    });
    return sendSuccess(res, { statusCode, message, data });
});

export const createInvoiceController = send(service.createInvoice, "Invoice created successfully", 201);
export const listInvoicesController = send(service.listInvoices, "Invoices fetched successfully");
export const getInvoiceController = send(service.getInvoice, "Invoice fetched successfully");
export const updateInvoiceController = send(service.updateInvoice, "Invoice updated successfully");
export const deleteInvoiceController = send(service.deleteInvoice, "Invoice deleted successfully");
export const sendInvoiceController = send(service.sendInvoice, "Invoice sent successfully");
export const markInvoicePaidController = send(service.markInvoicePaid, "Invoice marked paid successfully");
export const createExpenseController = send(service.createExpense, "Expense created successfully", 201);
export const listExpensesController = send(service.listExpenses, "Expenses fetched successfully");
export const getExpenseController = send(service.getExpense, "Expense fetched successfully");
export const updateExpenseController = send(service.updateExpense, "Expense updated successfully");
export const deleteExpenseController = send(service.deleteExpense, "Expense deleted successfully");
export const financeSummaryController = send(service.getFinanceSummary, "Finance summary fetched successfully");
export const financeResourceReportController = send(service.getFinanceResourceReport, "Finance report fetched successfully");
