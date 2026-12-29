import http from "http";

import app from "./app.js";
import env from "./config/env.js";
import connectDB from "./config/db.js";
import mongoose from "mongoose";
import initializeSocket from "./sockets/socket.js";
import { closeAllTenantConnections } from "./config/tenantDb.js";
import logger from "./core/utils/logger.js";

const startServer = async () => {
    let server;
    let io;
    let shuttingDown = false;

    try {
        await connectDB();

        server = http.createServer(app);
        io = initializeSocket(server);

        server.listen(env.port, () => {
            logger.info("HTTP server listening", {
                port: env.port,
                environment: env.nodeEnv,
            });
        });
    } catch (error) {
        logger.error("Server startup failed", { error: error.message });
        process.exitCode = 1;
        return;
    }

    const shutdown = async (signal) => {
        if (shuttingDown) {
            return;
        }
        shuttingDown = true;
        logger.info("Server shutdown requested", { signal });

        try {
            if (io) {
                await new Promise((resolve) => io.close(resolve));
            } else if (server?.listening) {
                await new Promise((resolve, reject) => {
                    server.close((error) => (error ? reject(error) : resolve()));
                });
            }
            await closeAllTenantConnections();
            await mongoose.disconnect();
            logger.info("Server shutdown completed");
        } catch (error) {
            logger.error("Server shutdown failed", { error: error.message });
            process.exitCode = 1;
        }
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));

    process.on("unhandledRejection", (reason) => {
        logger.error("Unhandled promise rejection caught (process kept alive)", {
            reason: reason?.message || reason,
        });
    });

    process.on("uncaughtException", (error) => {
        logger.error("Uncaught exception caught (process kept alive)", {
            error: error.message,
        });
    });
};

startServer();
