import {
    uploadExpenseReceipt,
    getExpenseReceipt,
    uploadInvoiceAttachment,
    getInvoiceAttachment,
} from "../services/financeReceiptService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const uploadExpenseReceiptController = async (req, res) => {
    const result = await uploadExpenseReceipt({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        expenseId: req.params.id,
        file: req.file,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Expense receipt uploaded successfully",
        data: result,
    });
};

const getExpenseReceiptController = async (req, res) => {
    const result = await getExpenseReceipt({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        expenseId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Expense receipt retrieved successfully",
        data: result,
    });
};

const uploadInvoiceAttachmentController = async (req, res) => {
    const result = await uploadInvoiceAttachment({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        invoiceId: req.params.id,
        file: req.file,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Invoice attachment uploaded successfully",
        data: result,
    });
};

const getInvoiceAttachmentController = async (req, res) => {
    const result = await getInvoiceAttachment({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        invoiceId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Invoice attachment retrieved successfully",
        data: result,
    });
};

export {
    uploadExpenseReceiptController,
    getExpenseReceiptController,
    uploadInvoiceAttachmentController,
    getInvoiceAttachmentController,
};
