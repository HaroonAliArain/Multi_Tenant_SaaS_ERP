import mongoose from "mongoose";
import env from "./env.js";
import logger from "../core/utils/logger.js";

const connectDB = async () => {
    try {
        const connection = await mongoose.connect(env.mongodbUri);
        logger.info("Connected to platform MongoDB", {
            host: connection.connection.host,
        });
        return connection;
    } catch (error) {
        logger.error("Platform MongoDB connection failed", {
            error: error.message,
        });
        throw error;
    }
};

export default connectDB;