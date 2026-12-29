import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import env from "../src/config/env.js";
import getTenantModel from "../src/core/utils/getTenantModel.js";
import Admin from "../src/modules/admin/models/adminModel.js";
import Tenant from "../src/modules/tenant/models/tenantModel.js";
import { userSchema } from "../src/modules/users/models/userModel.js";
import { employeeSchema } from "../src/modules/employees/models/employeeModel.js";
import { departmentSchema } from "../src/modules/departments/models/departmentModel.js";
import { designationSchema } from "../src/modules/designations/models/designationModel.js";
import { subscriptionSchema } from "../src/modules/subscriptions/models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../src/modules/subscriptions/models/subscriptionPlanModel.js";
import {
    closeAllTenantConnections,
    getTenantConnection,
} from "../src/config/tenantDb.js";

const suffix = process.env.CYPRESS_TEST_SUFFIX || "";
const platformDatabaseName = `erp_cypress_${suffix}`;
const tenantDatabaseName = `tenant_cypress_${suffix}`;
const tenantId = `cypress-${suffix}`;
const tenantSlug = `cypress-${suffix}`;
const testPassword = process.env.CYPRESS_TEST_PASSWORD || "Cypress-Test-Only-Password-42!";

const assertTestDatabaseTarget = () => {
    let uri;
    try {
        uri = new URL(env.mongodbUri);
    } catch {
        throw new Error("CYPRESS E2E requires a valid MongoDB URI.");
    }

    const databaseName = decodeURIComponent(uri.pathname.replace(/^\/+/, ""));
    if (
        !/^[a-f0-9]{12}$/.test(suffix)
        || !["127.0.0.1", "localhost"].includes(uri.hostname)
        || databaseName !== platformDatabaseName
        || !/^erp_cypress_[a-f0-9]{12}$/.test(platformDatabaseName)
        || !/^tenant_cypress_[a-f0-9]{12}$/.test(tenantDatabaseName)
    ) {
        throw new Error("Refusing Cypress seed: target must be a unique local test-only MongoDB database.");
    }
};

const createUser = async (User, { email, role, firstName, lastName }) => User.create({
    tenantId,
    email,
    firstName,
    lastName,
    passwordHash: await bcrypt.hash(testPassword, 10),
    role,
    isActive: true,
});

const createEmployee = async (Employee, {
    user,
    departmentId,
    designationId,
    employeeCode,
    managerId = null,
}) => {
    const employee = await Employee.create({
        tenantId,
        userId: user._id,
        departmentId,
        designationId,
        managerId,
        employeeCode,
        joiningDate: new Date("2024-01-01T00:00:00.000Z"),
        salary: 75000,
        salaryType: "monthly",
        employmentType: "full_time",
        status: "active",
    });
    user.employeeId = employee._id;
    await user.save();
    return employee;
};

const seed = async () => {
    assertTestDatabaseTarget();
    await mongoose.connect(env.mongodbUri);
    let tenant;
    try {
        tenant = await Tenant.create({
            tenantId,
            companyName: "Cypress Isolated Test Workspace",
            slug: tenantSlug,
            databaseName: tenantDatabaseName,
            status: "active",
            plan: "enterprise",
        });
        const SubscriptionPlan = mongoose.models.SubscriptionPlan
            || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
        const plan = await SubscriptionPlan.create({
            name: "Cypress Enterprise",
            // Must match Tenant.plan / planLimitMiddleware lookup ("enterprise").
            slug: "enterprise",
            description: "Isolated end-to-end fixture plan",
            price: 0,
            billingCycle: "monthly",
            features: ["all"],
            limits: { maxEmployees: null, maxProjects: null, maxStorage: null },
            isActive: true,
        });

        const connection = await getTenantConnection(tenantDatabaseName);
        const User = getTenantModel(connection, "User", userSchema);
        const Employee = getTenantModel(connection, "Employee", employeeSchema);
        const Department = getTenantModel(connection, "Department", departmentSchema);
        const Designation = getTenantModel(connection, "Designation", designationSchema);
        const Subscription = getTenantModel(connection, "Subscription", subscriptionSchema);

        await Subscription.create({
            tenantId,
            planId: plan._id,
            status: "active",
            billingCycle: "monthly",
            startDate: new Date(),
        });

        const department = await Department.create({
            tenantId,
            name: "Cypress Operations",
        });
        const designation = await Designation.create({
            tenantId,
            title: "Cypress Team Member",
            departmentId: department._id,
            level: 1,
        });

        const owner = await createUser(User, {
            email: `owner-${suffix}@example.test`,
            role: "company_owner",
            firstName: "Cypress",
            lastName: "Owner",
        });
        const manager = await createUser(User, {
            email: `manager-${suffix}@example.test`,
            role: "hr_manager",
            firstName: "Cypress",
            lastName: "Manager",
        });
        const employeeUser = await createUser(User, {
            email: `employee-${suffix}@example.test`,
            role: "employee",
            firstName: "Cypress",
            lastName: "Employee",
        });

        const ownerEmployee = await createEmployee(Employee, {
            user: owner,
            departmentId: department._id,
            designationId: designation._id,
            employeeCode: `OWN-${suffix}`,
        });
        const managerEmployee = await createEmployee(Employee, {
            user: manager,
            departmentId: department._id,
            designationId: designation._id,
            employeeCode: `MGR-${suffix}`,
            managerId: ownerEmployee._id,
        });
        await createEmployee(Employee, {
            user: employeeUser,
            departmentId: department._id,
            designationId: designation._id,
            employeeCode: `EMP-${suffix}`,
            managerId: managerEmployee._id,
        });

        await Admin.create({
            firstName: "Cypress",
            lastName: "Platform Admin",
            email: `admin-${suffix}@example.test`,
            passwordHash: await bcrypt.hash(testPassword, 10),
            role: "super_admin",
            isActive: true,
        });

        console.log("Created isolated Cypress fixtures in the local test-only MongoDB databases.");
    } catch (error) {
        if (tenant) {
            await Tenant.deleteOne({ _id: tenant._id });
        }
        throw error;
    } finally {
        await closeAllTenantConnections();
        await mongoose.disconnect();
    }
};

seed().catch((error) => {
    console.error("Cypress fixture setup failed:", error.message);
    process.exitCode = 1;
});
