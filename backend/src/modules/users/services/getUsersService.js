import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { userSchema } from "../models/userModel.js";

const getUsersService = async ({
    tenantId, tenantConnection, page = 1, limit = 10, search, role, isActive,
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);

    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);

    const skip = (currentPage - 1) * currentLimit;

    const filter = { tenantId };

    if (search) {
        const searchRegex = new RegExp(search.trim(), "i");

        filter.$or = [
            { firstName: searchRegex },
            { lastName: searchRegex },
            { email: searchRegex },
        ];
    }

    if (role) {
        filter.role = role;
    }

    if (typeof isActive === "boolean") {
        filter.isActive = isActive;
    }

    const [users, totalUsers] = await Promise.all([
        User.find(filter)
            .select("_id tenantId firstName lastName email role employeeId isActive lastLogin createdAt updatedAt")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(currentLimit)
            .lean(),

        User.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalUsers / currentLimit);

    return {
        users: users.map((user) => ({
            userId: user._id,
            tenantId: user.tenantId,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            employeeId: user.employeeId,
            isActive: user.isActive,
            lastLogin: user.lastLogin,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        })),

        pagination: {
            page: currentPage,
            limit: currentLimit,
            totalUsers,
            totalPages,
            hasNextPage: currentPage < totalPages,
            hasPreviousPage: currentPage > 1,
        },
    };
};

export default getUsersService;