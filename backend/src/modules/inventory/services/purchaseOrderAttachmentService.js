import mongoose from "mongoose";
import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { uploadFileToCloudinary, getSignedDownloadUrl } from "../../../core/services/cloudStorageService.js";
import { cloudinary } from "../../../config/cloudinary.js";

const uploadPurchaseOrderAttachment = async ({
    tenantId,
    tenantConnection,
    orderId,
    file,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError("Invalid purchase order ID", 400, "VALIDATION_ERROR");
    }

    if (!file) {
        throw new AppError("An attachment file is required", 400, "VALIDATION_ERROR");
    }

    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const order = await PurchaseOrder.findOne({ _id: orderId, tenantId });

    if (!order) {
        throw new AppError("Purchase order not found", 404, "NOT_FOUND");
    }

    const uploaded = await uploadFileToCloudinary({
        file,
        folder: `tenants/${tenantId}/purchase-orders`,
        cloudinaryClient,
    });

    const attachment = {
        publicId: uploaded.publicId,
        originalName: uploaded.originalName,
        format: uploaded.format,
        url: uploaded.publicId,
        size: uploaded.size || file.size || 0,
        uploadedAt: uploaded.uploadedAt,
    };

    order.attachments.push(attachment);
    await order.save();

    const signed = getSignedDownloadUrl({
        publicId: uploaded.publicId,
        format: uploaded.format,
        cloudinaryClient,
    });

    return {
        orderId: order._id,
        attachmentId: order.attachments[order.attachments.length - 1]._id,
        originalName: uploaded.originalName,
        downloadUrl: signed.downloadUrl,
        expiresAt: signed.expiresAt,
    };
};

const getPurchaseOrderAttachments = async ({
    tenantId,
    tenantConnection,
    orderId,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError("Invalid purchase order ID", 400, "VALIDATION_ERROR");
    }

    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const order = await PurchaseOrder.findOne({ _id: orderId, tenantId }).lean();

    if (!order) {
        throw new AppError("Purchase order not found", 404, "NOT_FOUND");
    }

    const attachments = (order.attachments || []).map((att) => {
        try {
            const signed = getSignedDownloadUrl({
                publicId: att.publicId,
                format: att.format,
                cloudinaryClient,
            });
            return {
                id: att._id,
                originalName: att.originalName,
                uploadedAt: att.uploadedAt,
                downloadUrl: signed.downloadUrl,
                expiresAt: signed.expiresAt,
            };
        } catch {
            return {
                id: att._id,
                originalName: att.originalName,
                uploadedAt: att.uploadedAt,
                url: att.url,
            };
        }
    });

    return {
        orderId: order._id,
        orderNumber: order.orderNumber,
        attachments,
    };
};

export {
    uploadPurchaseOrderAttachment,
    getPurchaseOrderAttachments,
};
