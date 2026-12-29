import logger from "../core/utils/logger.js";

let io;

const setSocketIO = (socketIO) => {
    io = socketIO;
};

const getSocketIO = () => io;

const emitNotification = ({ tenantId, userId, notification }) => {
    if (!io) {
        logger.warn("Socket.IO is not initialized");
        return;
    }

    const userRoom = `user:${tenantId}:${userId}`;

    io.to(userRoom).emit("notification:new", notification);

    logger.info(`Notification emitted to room ${userRoom}`);
};

const emitTenantBroadcast = ({ tenantId, event = "broadcast:alert", data }) => {
    if (!io) {
        logger.warn("Socket.IO is not initialized");
        return;
    }

    const tenantRoom = `tenant:${tenantId}`;
    io.to(tenantRoom).emit(event, data);

    logger.info(`Broadcast event ${event} emitted to room ${tenantRoom}`);
};

const emitTaskUpdate = ({ tenantId, taskId, update }) => {
    if (!io) {
        return;
    }

    const tenantRoom = `tenant:${tenantId}`;
    io.to(tenantRoom).emit("task:updated", { taskId, ...update });
};

export {
    setSocketIO,
    getSocketIO,
    emitNotification,
    emitTenantBroadcast,
    emitTaskUpdate,
};
