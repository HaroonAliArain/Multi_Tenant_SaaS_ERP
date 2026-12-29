import { verifyAccessToken } from "../core/utils/jwt.js";
import logger from "../core/utils/logger.js";
import markNotificationReadService from "../modules/notifications/services/markNotificationReadService.js";

const notificationSocket = (io) => {
    io.on("connection", (socket) => {
        try {
            // Check if socket was already authenticated by middleware
            let user = socket.user;

            if (!user) {
                const token = socket.handshake.auth?.token || socket.handshake.query?.token;
                if (!token) {
                    logger.warn(`Socket authentication failed: ${socket.id}`);
                    socket.disconnect(true);
                    return;
                }

                const decoded = verifyAccessToken(token);
                const { userId, tenantId, role } = decoded;

                if (!userId || !tenantId) {
                    logger.warn(`Invalid socket user data: ${socket.id}`);
                    socket.disconnect(true);
                    return;
                }

                socket.user = { userId, tenantId, role };
                user = socket.user;
            }

            const { userId, tenantId } = user;

            // Tenant-safe user-specific room
            const userRoom = `user:${tenantId}:${userId}`;
            const tenantRoom = `tenant:${tenantId}`;

            socket.join(userRoom);
            socket.join(tenantRoom);

            logger.info(`User ${userId} connected to notification socket [${socket.id}] in tenant ${tenantId}`);

            // Mark notification as read via socket
            socket.on("notification:read", async (data) => {
                try {
                    const notificationId = typeof data === "string" ? data : data?.notificationId;
                    if (!notificationId || !socket.tenantConnection) {
                        return;
                    }

                    await markNotificationReadService({
                        tenantId,
                        tenantConnection: socket.tenantConnection,
                        notificationId,
                        userId,
                    });

                    socket.emit("notification:read:ack", { notificationId, success: true });
                } catch (err) {
                    socket.emit("notification:error", { message: err.message });
                }
            });

            socket.on("disconnect", () => {
                logger.info(`User ${userId} disconnected from notification socket`);
            });
        } catch (error) {
            logger.warn(`Socket authentication error: ${error.message}`);
            socket.disconnect(true);
        }
    });
};

export default notificationSocket;
