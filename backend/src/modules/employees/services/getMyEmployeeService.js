import getTenantModel from "../../../core/utils/getTenantModel.js";
import { employeeSchema } from "../models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";
import AppError from "../../../core/errors/appError.js";

const getMyEmployeeService = async ({ tenantId, tenantConnection, userId }) => {
    if (!userId) {
        throw new AppError("Authenticated user ID is required", 401, "UNAUTHORIZED");
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const employee = await Employee.findOne({ tenantId, userId }).lean();

    if (!employee) {
        try {
            const User = getTenantModel(tenantConnection, "User", userSchema);
            const user = await User.findOne({ tenantId, _id: userId }).lean();
            if (user) {
                return {
                    employeeId: null,
                    phone: user.phone || "",
                    profilePhoto: user.profilePhoto || "",
                    departmentId: null,
                    designationId: null,
                    employeeCode: "EMP-ORG",
                    joiningDate: user.createdAt,
                    employmentType: "Full-Time",
                    status: "active",
                };
            }
        } catch {
            // Graceful fallback
        }
        throw new AppError("Employee profile not found", 404, "NOT_FOUND");
    }

    return {
        employeeId: employee._id,
        phone: employee.phone,
        profilePhoto: employee.profilePhoto,
        departmentId: employee.departmentId,
        designationId: employee.designationId,
        employeeCode: employee.employeeCode,
        joiningDate: employee.joiningDate,
        employmentType: employee.employmentType,
        status: employee.status,
    };
};

export default getMyEmployeeService;
