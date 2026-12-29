import getTenantModel from "../../../core/utils/getTenantModel.js";
import { employeeSchema } from "../models/employeeModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";
import { designationSchema } from "../../designations/models/designationModel.js";
import { userSchema } from "../../users/models/userModel.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getEmployeesService = async ({
    tenantId,
    tenantConnection,
    page,
    limit,
    search,
    departmentId,
    designationId,
    status,
    employmentType,
}) => {
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    let Department = null;
    let Designation = null;
    let User = null;
    try {
        Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    } catch {
        Department = null;
    }
    try {
        Designation = getTenantModel(tenantConnection, "Designation", designationSchema);
    } catch {
        Designation = null;
    }
    try {
        User = getTenantModel(tenantConnection, "User", userSchema);
    } catch {
        User = null;
    }

    const filter = { tenantId };

    if (status) {
        filter.status = status;
    }

    if (departmentId) {
        filter.departmentId = departmentId;
    }

    if (designationId) {
        filter.designationId = designationId;
    }

    if (employmentType) {
        filter.employmentType = employmentType;
    }

    if (search && search.trim()) {
        const safeSearch = escapeRegex(search.trim());
        filter.$or = [
            { employeeCode: { $regex: safeSearch, $options: "i" } },
            { phone: { $regex: safeSearch, $options: "i" } },
            { address: { $regex: safeSearch, $options: "i" } },
        ];
    }

    const isPaginated = page !== undefined || limit !== undefined || search !== undefined;
    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const skip = (currentPage - 1) * currentLimit;

    let query = Employee.find(filter).sort({ createdAt: -1 });

    if (isPaginated) {
        if (typeof query.skip === "function") {
            query = query.skip(skip);
        }
        if (typeof query.limit === "function") {
            query = query.limit(currentLimit);
        }
    }

    const employees = typeof query.lean === "function" ? await query.lean() : await query;
    const totalEmployees = Employee.countDocuments ? await Employee.countDocuments(filter) : (employees?.length || 0);

    const empList = Array.isArray(employees) ? employees : [];
    const userIds = [...new Set(empList.map((e) => e.userId?.toString()).filter(Boolean))];
    const deptIds = [...new Set(empList.map((e) => e.departmentId?.toString()).filter(Boolean))];
    const desigIds = [...new Set(empList.map((e) => e.designationId?.toString()).filter(Boolean))];

    const [users, depts, desigs] = await Promise.all([
        User?.find ? User.find({ tenantId, _id: { $in: userIds } }).select("_id firstName lastName email role profilePhoto").lean().catch(() => []) : [],
        Department?.find ? Department.find({ tenantId, _id: { $in: deptIds } }).select("_id name").lean().catch(() => []) : [],
        Designation?.find ? Designation.find({ tenantId, _id: { $in: desigIds } }).select("_id title").lean().catch(() => []) : [],
    ]);

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const deptMap = new Map(depts.map((d) => [d._id.toString(), d]));
    const desigMap = new Map(desigs.map((ds) => [ds._id.toString(), ds]));

    const mappedEmployees = empList.map((employee) => {
        const u = userMap.get(employee.userId?.toString());
        const d = deptMap.get(employee.departmentId?.toString());
        const ds = desigMap.get(employee.designationId?.toString());

        const fullName = u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "";

        return {
            _id: employee._id,
            id: employee._id,
            employeeId: employee._id,
            tenantId: employee.tenantId,
            userId: u ? {
                _id: u._id,
                id: u._id,
                firstName: u.firstName,
                lastName: u.lastName,
                name: fullName || u.email,
                email: u.email,
                role: u.role,
                profilePhoto: u.profilePhoto || "",
            } : employee.userId,
            name: fullName || employee.name || "Employee",
            email: u?.email || employee.email || "",
            phone: employee.phone,
            profilePhoto: employee.profilePhoto || u?.profilePhoto || "",
            departmentId: d ? { _id: d._id, id: d._id, name: d.name } : employee.departmentId,
            designationId: ds ? { _id: ds._id, id: ds._id, title: ds.title } : employee.designationId,
            departmentName: d?.name || "",
            designationTitle: ds?.title || "",
            managerId: employee.managerId,
            employeeCode: employee.employeeCode,
            joiningDate: employee.joiningDate,
            salary: employee.salary,
            salaryType: employee.salaryType,
            employmentType: employee.employmentType,
            status: employee.status,
            address: employee.address,
            emergencyContact: employee.emergencyContact || null,
            documents: employee.documents,
            createdAt: employee.createdAt,
            updatedAt: employee.updatedAt,
        };
    });

    if (isPaginated) {
        return {
            employees: mappedEmployees,
            pagination: {
                totalEmployees,
                totalPages: Math.ceil(totalEmployees / currentLimit) || 1,
                currentPage,
                limit: currentLimit,
            },
        };
    }

    return mappedEmployees;
};

export default getEmployeesService;
