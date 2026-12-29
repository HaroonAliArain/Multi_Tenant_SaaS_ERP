import mongoose from "mongoose";
import AdminAuditLog from "../models/adminAuditLogModel.js";
import logger from "../../../core/utils/logger.js";

const recordAdminAuditLog = async ({
    adminId,
    adminEmail,
    action,
    targetType = "tenant",
    targetId,
    details = {},
    ipAddress = "",
}) => {
    try {
        if (!adminId || !action || !targetId) {
            return null;
        }

        if (mongoose.connection.readyState !== 1) {
            logger.info(`[Audit (standalone)] Action: ${action} on ${targetType} [${targetId}] by ${adminEmail || adminId}`);
            return {
                adminId,
                adminEmail: adminEmail || "",
                action,
                targetType,
                targetId: String(targetId),
                details,
                ipAddress,
                createdAt: new Date(),
            };
        }

        const log = await AdminAuditLog.create({
            adminId,
            adminEmail: adminEmail || "",
            action,
            targetType,
            targetId: String(targetId),
            details,
            ipAddress,
        });

        logger.info(`[Audit] Admin action recorded: ${action} on ${targetType} [${targetId}] by ${adminEmail || adminId}`);
        return log;
    } catch (error) {
        logger.error("Failed to record admin audit log", { error: error.message });
        return null;
    }
};

const getAdminAuditLogs = async ({
    page = 1,
    limit = 20,
    action,
    targetId,
    targetType,
}) => {
    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (currentPage - 1) * currentLimit;

    const filter = {};
    if (action) {
        filter.action = action;
    }
    if (targetId) {
        filter.targetId = targetId;
    }
    if (targetType) {
        filter.targetType = targetType;
    }

    if (mongoose.connection.readyState !== 1) {
        return {
            logs: [],
            pagination: {
                totalLogs: 0,
                totalPages: 0,
                currentPage,
                limit: currentLimit,
            },
        };
    }

    const [logs, totalLogs] = await Promise.all([
        AdminAuditLog.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(currentLimit)
            .lean(),
        AdminAuditLog.countDocuments(filter),
    ]);

    return {
        logs,
        pagination: {
            totalLogs,
            totalPages: Math.ceil(totalLogs / currentLimit) || 1,
            currentPage,
            limit: currentLimit,
        },
    };
};

export {
    recordAdminAuditLog,
    getAdminAuditLogs,
};
