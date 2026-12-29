import { Server } from "socket.io";

import env from "../config/env.js";
import logger from "../core/utils/logger.js";
import notificationSocket from "./notificationSocket.js";
import chatSocket from "./chatSocket.js";
import { setSocketIO } from "./notificationEmitter.js";

const initializeSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: env.clientUrl,
            credentials: true,
        },
    });

    setSocketIO(io);
    notificationSocket(io);
    chatSocket(io);

    io.on("connection", (socket) => {
        logger.info(`Socket connected: ${socket.id}`);

        socket.on("disconnect", () => {
            logger.info(`Socket disconnected: ${socket.id}`);
        });
    });

    return io;
};

export default initializeSocket;