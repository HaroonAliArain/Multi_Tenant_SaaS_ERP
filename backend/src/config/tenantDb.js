import mongoose from "mongoose";
import env from "./env.js";
import logger from "../core/utils/logger.js";

const tenantConnections = new Map();
const inFlightConnections = new Map();

const getTenantConnection = async (databaseName) => {
    if (!databaseName) {
        throw new Error("Tenant database name is required");
    }

    // Return existing active connection if available.
    if (tenantConnections.has(databaseName)) {
        const existingConnection = tenantConnections.get(databaseName);
        if (existingConnection.readyState === 1) {
            return existingConnection;
        }
        tenantConnections.delete(databaseName);
    }

    // Deduplicate in-flight connection promises
    if (inFlightConnections.has(databaseName)) {
        return inFlightConnections.get(databaseName);
    }

    const connectPromise = (async () => {
        try {
            const connection = mongoose.createConnection(env.mongodbUri, {
                dbName: databaseName,
                maxPoolSize: 10,
                serverSelectionTimeoutMS: 10000,
            });

            if (typeof connection.on === "function") {
                connection.on("error", (err) => {
                    logger.warn("Tenant database connection error", { databaseName, error: err.message });
                    tenantConnections.delete(databaseName);
                });
            }

            await connection.asPromise();
            tenantConnections.set(databaseName, connection);
            logger.info("Tenant database connected", { databaseName });
            return connection;
        } finally {
            inFlightConnections.delete(databaseName);
        }
    })();

    inFlightConnections.set(databaseName, connectPromise);
    return connectPromise;
};

const closeTenantConnection = async (databaseName) => {
    const connection = tenantConnections.get(databaseName);
    if (!connection) return;

    await connection.close();
    tenantConnections.delete(databaseName);
    logger.info("Tenant database disconnected", { databaseName });
};

const closeAllTenantConnections = async () => {
    const connections = Array.from(tenantConnections.values());
    await Promise.all(connections.map((connection) => connection.close()));
    tenantConnections.clear();
    logger.info("All tenant database connections closed");
};

export { getTenantConnection, closeTenantConnection, closeAllTenantConnections };
