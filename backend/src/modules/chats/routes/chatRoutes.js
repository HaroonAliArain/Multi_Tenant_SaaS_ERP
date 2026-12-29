import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createConversationController from "../controllers/createConversationController.js";
import getConversationsController from "../controllers/getConversationsController.js";
import getConversationController from "../controllers/getConversationController.js";
import sendMessageController from "../controllers/sendMessageController.js";
import getMessagesController from "../controllers/getMessagesController.js";
import markMessageAsReadController from "../controllers/markMessageAsReadController.js";
import deleteConversationController from "../controllers/deleteConversationController.js";

import createConversationValidator from "../validators/createConversationValidator.js";
import sendMessageValidator from "../validators/sendMessageValidator.js";

import asyncHandler from "../../../core/utils/asyncHandler.js";
import { userSchema } from "../../users/models/userModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

const router = express.Router();

router.get("/team-members", authMiddleware, tenantContextMiddleware, asyncHandler(async (req, res) => {
    const tenantId = req.user?.tenantId || req.tenantId || req.tenant?.tenantId;
    const User = getTenantModel(req.tenantConnection, "User", userSchema);
    const users = await User.find({ tenantId, isActive: { $ne: false } })
        .select("_id firstName lastName email role employeeId isActive profilePhoto")
        .lean();
    res.status(200).json({
        success: true,
        data: users.map((u) => ({
            _id: u._id,
            id: u._id,
            firstName: u.firstName,
            lastName: u.lastName,
            name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email,
            email: u.email,
            role: u.role,
            profilePhoto: u.profilePhoto || "",
        })),
    });
}));

router.post("/conversations", authMiddleware, tenantContextMiddleware, validateMiddleware(createConversationValidator), asyncHandler(createConversationController));
router.get("/conversations", authMiddleware, tenantContextMiddleware, asyncHandler(getConversationsController));
router.get("/conversations/:conversationId", authMiddleware, tenantContextMiddleware, asyncHandler(getConversationController));
router.post("/conversations/:conversationId/messages", authMiddleware, tenantContextMiddleware, validateMiddleware(sendMessageValidator), asyncHandler(sendMessageController));
router.get("/conversations/:conversationId/messages", authMiddleware, tenantContextMiddleware, asyncHandler(getMessagesController));
router.patch("/messages/:messageId/read", authMiddleware, tenantContextMiddleware, asyncHandler(markMessageAsReadController));
router.delete("/conversations/:conversationId", authMiddleware, tenantContextMiddleware, asyncHandler(deleteConversationController));

export default router;
