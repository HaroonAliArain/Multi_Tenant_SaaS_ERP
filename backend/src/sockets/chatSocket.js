import mongoose from "mongoose";

import { verifyAccessToken } from "../core/utils/jwt.js";
import getTenantModel from "../core/utils/getTenantModel.js";
import resolveTenant from "../modules/tenant/services/tenantResolverService.js";
import logger from "../core/utils/logger.js";

import { conversationSchema } from "../modules/chats/models/conversationModel.js";
import sendMessage from "../modules/chats/services/sendMessageService.js";

const initializeChatSocket = (io, tenantResolver = resolveTenant) => {
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token || socket.handshake.query?.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decodedToken = verifyAccessToken(token);
            const { userId, tenantId, role } = decodedToken;

            if (!userId || !tenantId) {
                return next(new Error("Invalid socket credentials"));
            }

            const { connection } = await tenantResolver(tenantId);

            const user = { userId, tenantId };
            if (role) user.role = role;
            socket.user = user;
            socket.tenantConnection = connection;

            next();
        } catch (error) {
            logger.warn(`Chat socket authentication failed: ${error.message}`);
            next(new Error("Socket authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        const { userId, tenantId } = socket.user;

        // Auto-join user-specific chat room
        socket.join(`user:${tenantId}:${userId}`);

        socket.on("conversation:join", async (conversationId) => {
            try {
                if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                    socket.emit("chat:error", { message: "Invalid conversation ID" });
                    return;
                }

                const Conversation = getTenantModel(socket.tenantConnection, "Conversation", conversationSchema);

                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    tenantId,
                    participants: userId,
                }).select("_id");

                if (!conversation) {
                    socket.emit("chat:error", { message: "Conversation not found" });
                    return;
                }

                socket.join(`conversation:${tenantId}:${conversationId}`);
                socket.emit("conversation:joined", { conversationId });
            } catch (error) {
                socket.emit("chat:error", { message: error.message });
            }
        });

        socket.on("conversation:leave", (conversationId) => {
            if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                socket.emit("chat:error", { message: "Invalid conversation ID" });
                return;
            }

            socket.leave(`conversation:${tenantId}:${conversationId}`);
            socket.emit("conversation:left", { conversationId });
        });

        socket.on("conversation:typing", (data) => {
            try {
                const { conversationId, isTyping } = data || {};
                if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
                    return;
                }

                const conversationRoom = `conversation:${tenantId}:${conversationId}`;
                // Broadcast to everyone else in this conversation
                socket.to(conversationRoom).emit("conversation:typing", {
                    conversationId,
                    userId,
                    isTyping: Boolean(isTyping),
                });
            } catch (err) {
                logger.warn(`Error in conversation:typing: ${err.message}`);
            }
        });

        socket.on("message:read", (data) => {
            try {
                const { conversationId, messageId } = data || {};
                if (!conversationId || !messageId) {
                    return;
                }

                const conversationRoom = `conversation:${tenantId}:${conversationId}`;
                io.to(conversationRoom).emit("message:read", {
                    conversationId,
                    messageId,
                    userId,
                });
            } catch (err) {
                logger.warn(`Error in message:read: ${err.message}`);
            }
        });

        socket.on("message:send", async (data) => {
            try {
                const { conversationId, content, messageType = "text" } = data || {};

                if (!conversationId || !content) {
                    socket.emit("chat:error", { message: "Conversation ID and message content are required" });
                    return;
                }

                if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                    socket.emit("chat:error", { message: "Invalid conversation ID" });
                    return;
                }

                const message = await sendMessage({
                    tenantConnection: socket.tenantConnection,
                    tenantId,
                    userId,
                    conversationId,
                    content,
                    messageType,
                });

                io.to(`conversation:${tenantId}:${conversationId}`)
                    .emit("message:new", { message });
            } catch (error) {
                socket.emit("chat:error", { message: error.message });
            }
        });

        socket.on("disconnect", () => {
            logger.info(`Chat socket disconnected: ${userId}`);
        });
    });
};

export default initializeChatSocket;
