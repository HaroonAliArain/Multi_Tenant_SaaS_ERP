import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updatePurchaseOrderStatusService = async ({
    tenantId, tenantConnection, purchaseOrderId, status
}) => {
    if (!mongoose.Types.ObjectId.isValid(purchaseOrderId)) {
        throw new AppError(
            "Invalid purchase order ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);

    const purchaseOrder = await PurchaseOrder.findOne({ _id: purchaseOrderId, tenantId });

    if (!purchaseOrder) {
        throw new AppError(
            "Purchase order not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStatus = purchaseOrder.status;

    purchaseOrder.status = status;
    await purchaseOrder.save();

    if (oldStatus !== status) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: purchaseOrder.createdBy,
            title: "Purchase Order Status Updated",
            message: `Purchase order "${purchaseOrder.orderNumber}" status has been changed from ${oldStatus} to ${status}.`,
            type: "system",
            referenceId: purchaseOrder._id,
            referenceType: "PurchaseOrder"
        });
    }

    if (status === "approved" && oldStatus !== "approved") {
        const warehouse = await Warehouse.findOne({
            _id: purchaseOrder.warehouseId,
            tenantId
        });

        if (warehouse && warehouse.managerId) {
            await createNotificationService({
                tenantId,
                tenantConnection,
                userId: warehouse.managerId,
                title: "Purchase Order Approved",
                message: `Purchase order "${purchaseOrder.orderNumber}" has been approved for your warehouse.`,
                type: "system",
                referenceId: purchaseOrder._id,
                referenceType: "PurchaseOrder"
            });
        }
    }

    if (status === "received" && oldStatus !== "received") {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: purchaseOrder.createdBy,
            title: "Purchase Order Received",
            message: `Purchase order "${purchaseOrder.orderNumber}" has been received.`,
            type: "system",
            referenceId: purchaseOrder._id,
            referenceType: "PurchaseOrder"
        });
    }

    if (status === "cancelled" && oldStatus !== "cancelled") {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: purchaseOrder.createdBy,
            title: "Purchase Order Cancelled",
            message: `Purchase order "${purchaseOrder.orderNumber}" has been cancelled.`,
            type: "system",
            referenceId: purchaseOrder._id,
            referenceType: "PurchaseOrder"
        });
    }

    return purchaseOrder;
};

export default updatePurchaseOrderStatusService;