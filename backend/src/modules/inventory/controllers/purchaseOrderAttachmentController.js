import { uploadPurchaseOrderAttachment, getPurchaseOrderAttachments } from "../services/purchaseOrderAttachmentService.js";
import { sendSuccess } from "../../../core/utils/response.js";

const uploadPurchaseOrderAttachmentController = async (req, res) => {
    const result = await uploadPurchaseOrderAttachment({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        orderId: req.params.id,
        file: req.file,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order attachment uploaded successfully",
        data: result,
    });
};

const getPurchaseOrderAttachmentsController = async (req, res) => {
    const result = await getPurchaseOrderAttachments({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        orderId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order attachments retrieved successfully",
        data: result,
    });
};

export {
    uploadPurchaseOrderAttachmentController,
    getPurchaseOrderAttachmentsController,
};
