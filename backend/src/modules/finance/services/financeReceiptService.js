import mongoose from "mongoose";
import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { expenseSchema } from "../models/expenseModel.js";
import { invoiceSchema } from "../models/invoiceModel.js";
import { uploadFileToCloudinary, getSignedDownloadUrl } from "../../../core/services/cloudStorageService.js";
import { cloudinary } from "../../../config/cloudinary.js";

const uploadExpenseReceipt = async ({
    tenantId,
    tenantConnection,
    expenseId,
    file,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(expenseId)) {
        throw new AppError("Invalid expense ID", 400, "VALIDATION_ERROR");
    }

    if (!file) {
        throw new AppError("A receipt file is required", 400, "VALIDATION_ERROR");
    }

    const Expense = getTenantModel(tenantConnection, "Expense", expenseSchema);
    const expense = await Expense.findOne({ _id: expenseId, tenantId });

    if (!expense) {
        throw new AppError("Expense not found", 404, "NOT_FOUND");
    }

    const uploaded = await uploadFileToCloudinary({
        file,
        folder: `tenants/${tenantId}/expenses`,
        cloudinaryClient,
    });

    expense.receipt = {
        publicId: uploaded.publicId,
        originalName: uploaded.originalName,
        format: uploaded.format,
        url: uploaded.publicId,
        size: uploaded.size || file.size || 0,
        uploadedAt: uploaded.uploadedAt,
    };

    await expense.save();

    const signed = getSignedDownloadUrl({
        publicId: uploaded.publicId,
        format: uploaded.format,
        cloudinaryClient,
    });

    return {
        expenseId: expense._id,
        originalName: uploaded.originalName,
        downloadUrl: signed.downloadUrl,
        expiresAt: signed.expiresAt,
    };
};

const getExpenseReceipt = async ({
    tenantId,
    tenantConnection,
    expenseId,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(expenseId)) {
        throw new AppError("Invalid expense ID", 400, "VALIDATION_ERROR");
    }

    const Expense = getTenantModel(tenantConnection, "Expense", expenseSchema);
    const expense = await Expense.findOne({ _id: expenseId, tenantId }).lean();

    if (!expense) {
        throw new AppError("Expense not found", 404, "NOT_FOUND");
    }

    if (!expense.receipt?.publicId) {
        throw new AppError("Expense has no receipt uploaded", 404, "NOT_FOUND");
    }

    const signed = getSignedDownloadUrl({
        publicId: expense.receipt.publicId,
        format: expense.receipt.format,
        cloudinaryClient,
    });

    return {
        expenseId: expense._id,
        originalName: expense.receipt.originalName,
        uploadedAt: expense.receipt.uploadedAt,
        downloadUrl: signed.downloadUrl,
        expiresAt: signed.expiresAt,
    };
};

const uploadInvoiceAttachment = async ({
    tenantId,
    tenantConnection,
    invoiceId,
    file,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
        throw new AppError("Invalid invoice ID", 400, "VALIDATION_ERROR");
    }

    if (!file) {
        throw new AppError("An attachment file is required", 400, "VALIDATION_ERROR");
    }

    const Invoice = getTenantModel(tenantConnection, "Invoice", invoiceSchema);
    const invoice = await Invoice.findOne({ _id: invoiceId, tenantId });

    if (!invoice) {
        throw new AppError("Invoice not found", 404, "NOT_FOUND");
    }

    const uploaded = await uploadFileToCloudinary({
        file,
        folder: `tenants/${tenantId}/invoices`,
        cloudinaryClient,
    });

    invoice.attachment = {
        publicId: uploaded.publicId,
        originalName: uploaded.originalName,
        format: uploaded.format,
        url: uploaded.publicId,
        size: uploaded.size || file.size || 0,
        uploadedAt: uploaded.uploadedAt,
    };

    await invoice.save();

    const signed = getSignedDownloadUrl({
        publicId: uploaded.publicId,
        format: uploaded.format,
        cloudinaryClient,
    });

    return {
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber,
        originalName: uploaded.originalName,
        downloadUrl: signed.downloadUrl,
        expiresAt: signed.expiresAt,
    };
};

const getInvoiceAttachment = async ({
    tenantId,
    tenantConnection,
    invoiceId,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
        throw new AppError("Invalid invoice ID", 400, "VALIDATION_ERROR");
    }

    const Invoice = getTenantModel(tenantConnection, "Invoice", invoiceSchema);
    const invoice = await Invoice.findOne({ _id: invoiceId, tenantId }).lean();

    if (!invoice) {
        throw new AppError("Invoice not found", 404, "NOT_FOUND");
    }

    if (!invoice.attachment?.publicId) {
        throw new AppError("Invoice has no attachment uploaded", 404, "NOT_FOUND");
    }

    const signed = getSignedDownloadUrl({
        publicId: invoice.attachment.publicId,
        format: invoice.attachment.format,
        cloudinaryClient,
    });

    return {
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber,
        originalName: invoice.attachment.originalName,
        uploadedAt: invoice.attachment.uploadedAt,
        downloadUrl: signed.downloadUrl,
        expiresAt: signed.expiresAt,
    };
};

export {
    uploadExpenseReceipt,
    getExpenseReceipt,
    uploadInvoiceAttachment,
    getInvoiceAttachment,
};
