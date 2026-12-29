import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const meController = async (req, res) => {
    const User = getTenantModel(req.tenantConnection, "User", userSchema);

    const user = await User.findOne({
        _id: req.user.userId,
        tenantId: req.user.tenantId,
    });

    if (!user) {
        throw new AppError(
            "Authenticated user not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    const companyName = req.tenant?.companyName || "Apex Global Technologies";

    let profilePhoto = user.profilePhoto || "";
    if (!profilePhoto && user._id) {
        try {
            const Employee = getTenantModel(req.tenantConnection, "Employee", employeeSchema);
            const employee = await Employee.findOne({
                tenantId: req.user.tenantId,
                userId: user._id,
            }).lean();
            if (employee?.profilePhoto) {
                profilePhoto = employee.profilePhoto;
            }
        } catch {
            // Ignore fallback lookup errors
        }
    }

    return res.status(200).json({
        success: true,
        message: "Authenticated user",
        data: {
            id: user._id,
            tenantId: user.tenantId,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            employeeId: user.employeeId,
            profilePhoto,
            isActive: user.isActive,
            lastLogin: user.lastLogin,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            companyName,
            tenantName: companyName,
            plan: String(req.tenant?.plan || "free").toLowerCase().split("-")[0],
        },
    });
};

export default meController;
