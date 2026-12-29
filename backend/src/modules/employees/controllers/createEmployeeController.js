import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createEmployeeService from "../services/createEmployeeService.js";

const createEmployeeController = asyncHandler(async (req, res) => {
    const employee = await createEmployeeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.body.userId,
        phone: req.body.phone,
        profilePhoto: req.body.profilePhoto,
        departmentId: req.body.departmentId,
        designationId: req.body.designationId,
        managerId: req.body.managerId,
        employeeCode: req.body.employeeCode,
        joiningDate: req.body.joiningDate,
        salary: req.body.salary,
        salaryType: req.body.salaryType,
        employmentType: req.body.employmentType,
        status: req.body.status,
        address: req.body.address,
        emergencyContact: req.body.emergencyContact,
        documents: req.body.documents,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Employee created successfully",
        data: employee,
    });
}
);

export default createEmployeeController;