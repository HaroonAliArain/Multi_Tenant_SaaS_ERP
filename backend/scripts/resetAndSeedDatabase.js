import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../src/config/db.js";
import env from "../src/config/env.js";

// Platform Models
import Tenant from "../src/modules/tenant/models/tenantModel.js";
import Admin from "../src/modules/admin/models/adminModel.js";
import { subscriptionPlanSchema } from "../src/modules/subscriptions/models/subscriptionPlanModel.js";

// Tenant Schemas
import { userSchema } from "../src/modules/users/models/userModel.js";
import { departmentSchema } from "../src/modules/departments/models/departmentModel.js";
import { designationSchema } from "../src/modules/designations/models/designationModel.js";
import { employeeSchema } from "../src/modules/employees/models/employeeModel.js";
import { customerSchema } from "../src/modules/crm/models/customerModel.js";
import { dealSchema } from "../src/modules/crm/models/dealModel.js";
import { projectSchema } from "../src/modules/projects/models/projectModel.js";
import { taskSchema } from "../src/modules/tasks/models/taskModel.js";
import { attendanceSchema } from "../src/modules/attendance/models/attendanceModel.js";
import { leaveSchema } from "../src/modules/leaves/models/leaveModel.js";
import { payrollSchema } from "../src/modules/payroll/models/payrollModel.js";
import { financeTransactionSchema } from "../src/modules/finance/models/financeTransactionModel.js";
import { invoiceSchema } from "../src/modules/finance/models/invoiceModel.js";
import { jobOpeningSchema } from "../src/modules/recruitment/models/jobOpeningModel.js";
import { candidateSchema } from "../src/modules/recruitment/models/candidateModel.js";
import { applicationSchema } from "../src/modules/recruitment/models/applicationModel.js";
import { warehouseSchema } from "../src/modules/inventory/models/warehouseModel.js";
import { categorySchema } from "../src/modules/inventory/models/categoryModel.js";
import { supplierSchema } from "../src/modules/inventory/models/supplierModel.js";
import { productSchema } from "../src/modules/inventory/models/productModel.js";
import { conversationSchema } from "../src/modules/chats/models/conversationModel.js";
import { messageSchema } from "../src/modules/chats/models/messageModel.js";
import { subscriptionSchema } from "../src/modules/subscriptions/models/subscriptionModel.js";

const getTenantConn = async (dbName) => {
    return mongoose.createConnection(env.mongodbUri, {
        dbName,
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 15000,
    }).asPromise();
};

const run = async () => {
    console.log("=== STARTING FULL DATABASE RESET & CLEAN SEEDING ===");
    await connectDB();

    // 1. Verify / Preserve Super Admin
    console.log("-> Verifying Super Admin...");
    const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || "engineerharoon129@gmail.com").toLowerCase().trim();
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || "HAR12@alioon7araiN";
    let superAdmin = await Admin.findOne({ email: superAdminEmail });
    if (!superAdmin) {
        const hash = await bcrypt.hash(superAdminPassword, 12);
        superAdmin = await Admin.create({
            firstName: "Platform",
            lastName: "Super Admin",
            email: superAdminEmail,
            passwordHash: hash,
            password: hash,
            role: "super_admin",
            isActive: true,
        });
        console.log("Created Super Admin:", superAdminEmail);
    } else {
        const hash = await bcrypt.hash(superAdminPassword, 12);
        superAdmin.passwordHash = hash;
        superAdmin.password = hash;
        superAdmin.isActive = true;
        await superAdmin.save();
        console.log("Preserved & verified Super Admin:", superAdminEmail);
    }

    // 2. Fetch all existing tenants and drop their isolated databases
    console.log("-> Dropping old tenant databases...");
    const oldTenants = await Tenant.find({});
    for (const t of oldTenants) {
        if (t.databaseName) {
            try {
                const conn = await getTenantConn(t.databaseName);
                await conn.dropDatabase();
                await conn.close();
                console.log(`Dropped database: ${t.databaseName} (${t.slug})`);
            } catch (err) {
                console.warn(`Could not drop ${t.databaseName}:`, err.message);
            }
        }
    }
    // Also drop new ones if already existing
    for (const dbName of ["tenant_apex_global", "tenant_nexis_systems"]) {
        try {
            const conn = await getTenantConn(dbName);
            await conn.dropDatabase();
            await conn.close();
        } catch (_) {}
    }

    // 3. Delete old tenant documents from platform_db
    await Tenant.deleteMany({});
    console.log("Cleared existing tenants from platform database.");

    // 4. Seed Platform Subscription Plans
    console.log("-> Seeding Platform Subscription Plans...");
    const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
    await SubscriptionPlan.deleteMany({});

    const plansToSeed = [
        {
            name: "Free Tier",
            slug: "free",
            description: "Essential starter toolkit for small teams getting started with cloud operations.",
            price: 0,
            billingCycle: "monthly",
            limits: { maxEmployees: 3, maxProjects: 5, maxStorage: 0.1 },
            features: [
                "Up to 3 team members",
                "100 MB document storage",
                "Core modules: Dashboard, Employees, Attendance, Leaves, Tasks, Chat, Reports",
                "Community support",
            ],
            isActive: true,
        },
        {
            name: "Starter",
            slug: "starter",
            description: "For emerging businesses adding CRM, Projects, and Inventory to their workflow.",
            // PKR at ~279 PKR/USD (Pakistan open-market sell, 13 Dec 2026): $29 → Rs 8,091
            price: 8091,
            billingCycle: "monthly",
            limits: { maxEmployees: 10, maxProjects: 25, maxStorage: 10 },
            features: [
                "Up to 10 team members",
                "10 GB cloud storage",
                "Everything in Free",
                "Projects & Tasks collaboration",
                "CRM & sales deals pipeline",
                "Multi-warehouse inventory",
            ],
            isActive: true,
        },
        {
            name: "Professional",
            slug: "professional",
            description: "Full-scale operations including Payroll, Finance invoicing, and Recruitment ATS.",
            // $79 → Rs 22,041
            price: 22041,
            billingCycle: "monthly",
            limits: { maxEmployees: 30, maxProjects: 100, maxStorage: 25 },
            features: [
                "Up to 30 team members",
                "25 GB document storage",
                "Everything in Starter",
                "Payroll runs & payslips",
                "Finance ledger & PDF invoicing",
                "Recruitment ATS & interviews",
            ],
            isActive: true,
        },
        {
            name: "Enterprise",
            slug: "enterprise",
            description: "Highest capacity with Executive AI Assistant and full module unlock.",
            // $199 → Rs 55,521
            price: 55521,
            billingCycle: "monthly",
            limits: { maxEmployees: 50, maxProjects: 1000, maxStorage: 60 },
            features: [
                "Up to 50 team members",
                "60 GB high-performance storage",
                "Everything in Professional",
                "AI Assistant module",
                "Priority support",
            ],
            isActive: true,
        },
        // Yearly variants (≈ 15% off monthly × 12, at 279 PKR/USD)
        {
            name: "Starter (Annual)",
            slug: "starter-yearly",
            description: "Annual commitment with 15% discount.",
            price: 82452,
            billingCycle: "yearly",
            limits: { maxEmployees: 10, maxProjects: 25, maxStorage: 10 },
            features: [
                "Up to 10 team members",
                "10 GB cloud storage",
                "Everything in Free",
                "Projects, CRM & Inventory modules",
            ],
            isActive: true,
        },
        {
            name: "Professional (Annual)",
            slug: "professional-yearly",
            description: "Annual commitment with 15% discount.",
            price: 224527,
            billingCycle: "yearly",
            limits: { maxEmployees: 30, maxProjects: 100, maxStorage: 25 },
            features: [
                "Up to 30 team members",
                "25 GB document storage",
                "Everything in Starter",
                "Payroll, Finance & Recruitment modules",
            ],
            isActive: true,
        },
        {
            name: "Enterprise (Annual)",
            slug: "enterprise-yearly",
            description: "Annual enterprise plan with AI Assistant unlocked.",
            price: 565896,
            billingCycle: "yearly",
            limits: { maxEmployees: 50, maxProjects: 1000, maxStorage: 60 },
            features: [
                "Up to 50 team members",
                "60 GB high-performance storage",
                "Everything in Professional",
                "AI Assistant module",
            ],
            isActive: true,
        },
    ];

    const seededPlans = await SubscriptionPlan.insertMany(plansToSeed);
    console.log(`Seeded ${seededPlans.length} subscription plans in platform database.`);

    const freePlan = seededPlans.find((p) => p.slug === "free");

    // 5. Create Tenant 1: Apex Global Technologies
    console.log("-> Creating Tenant 1: Apex Global Technologies...");
    const tenant1 = await Tenant.create({
        tenantId: "apex-global",
        companyName: "Apex Global Technologies",
        slug: "apex-global",
        databaseName: "tenant_apex_global",
        status: "active",
        plan: "free",
    });
    console.log("Created Tenant 1 record in platform_db:", tenant1.slug);

    // 6. Connect to Tenant 1 database and seed full data
    console.log("-> Connecting to tenant_apex_global...");
    const conn1 = await getTenantConn("tenant_apex_global");

    const User = conn1.model("User", userSchema);
    const Department = conn1.model("Department", departmentSchema);
    const Designation = conn1.model("Designation", designationSchema);
    const Employee = conn1.model("Employee", employeeSchema);
    const Customer = conn1.model("Customer", customerSchema);
    const Deal = conn1.model("Deal", dealSchema);
    const Project = conn1.model("Project", projectSchema);
    const Task = conn1.model("Task", taskSchema);
    const Attendance = conn1.model("Attendance", attendanceSchema);
    const Leave = conn1.model("Leave", leaveSchema);
    const Payroll = conn1.model("Payroll", payrollSchema);
    const FinanceTx = conn1.model("FinanceTransaction", financeTransactionSchema);
    const Invoice = conn1.model("Invoice", invoiceSchema);
    const JobOpening = conn1.model("JobOpening", jobOpeningSchema);
    const Candidate = conn1.model("Candidate", candidateSchema);
    const Application = conn1.model("Application", applicationSchema);
    const Warehouse = conn1.model("Warehouse", warehouseSchema);
    const Category = conn1.model("Category", categorySchema);
    const Supplier = conn1.model("Supplier", supplierSchema);
    const Product = conn1.model("Product", productSchema);
    const Conversation = conn1.model("Conversation", conversationSchema);
    const Message = conn1.model("Message", messageSchema);
    const Subscription = conn1.model("Subscription", subscriptionSchema);

    // Seed Departments
    const deptExec = await Department.create({
        tenantId: "apex-global",
        name: "Executive Leadership",
        description: "Company leadership, corporate governance, and technical architecture.",
        isActive: true,
    });
    const deptEng = await Department.create({
        tenantId: "apex-global",
        name: "Software Engineering",
        description: "Core cloud architecture, backend microservices, and client platforms.",
        isActive: true,
    });
    const deptProd = await Department.create({
        tenantId: "apex-global",
        name: "Product & Quality Assurance",
        description: "Product roadmap, sprint delivery, and automated verification.",
        isActive: true,
    });

    // Seed Designations
    const desigArchitect = await Designation.create({
        tenantId: "apex-global",
        title: "Principal Architect & Founder",
        departmentId: deptExec._id,
        level: 1,
        isActive: true,
    });
    const desigPM = await Designation.create({
        tenantId: "apex-global",
        title: "Senior Technical Project Manager",
        departmentId: deptEng._id,
        level: 2,
        isActive: true,
    });
    const desigDev = await Designation.create({
        tenantId: "apex-global",
        title: "Full Stack Software Engineer",
        departmentId: deptEng._id,
        level: 3,
        isActive: true,
    });

    // Hash passwords for the 3 specified users
    const hashHaroon = await bcrypt.hash("Har##oon12@", 12);
    const hashAli = await bcrypt.hash("AliYTAhmed77!", 12);
    const hashMehammad = await bcrypt.hash("Ali124@shaQran", 12);

    // Create Users
    const userHaroon = await User.create({
        tenantId: "apex-global",
        firstName: "Haroon",
        lastName: "Ali",
        email: "har33oon85ali@gmail.com",
        passwordHash: hashHaroon,
        role: "company_owner",
        isActive: true,
    });

    const userAli = await User.create({
        tenantId: "apex-global",
        firstName: "Ali",
        lastName: "Ahmed",
        email: "haroonofficilyt@gmail.com",
        passwordHash: hashAli,
        role: "project_manager",
        isActive: true,
    });

    const userMehammad = await User.create({
        tenantId: "apex-global",
        firstName: "Mehammad",
        lastName: "Ali",
        email: "shaqran124@gmail.com",
        passwordHash: hashMehammad,
        role: "employee",
        isActive: true,
    });

    // Create Employee Records
    const empHaroon = await Employee.create({
        tenantId: "apex-global",
        userId: userHaroon._id,
        departmentId: deptExec._id,
        designationId: desigArchitect._id,
        employeeCode: "APX-001",
        joiningDate: new Date("2024-01-01"),
        salary: 3487500,
        salaryType: "monthly",
        employmentType: "full_time",
        status: "active",
        phone: "+92 300 1234567",
        address: "Executive Tech Park, Lahore, Pakistan",
        emergencyContact: {
            name: "Fatima Ali",
            relation: "Spouse",
            phone: "+92 300 9876543",
        },
    });

    const empAli = await Employee.create({
        tenantId: "apex-global",
        userId: userAli._id,
        departmentId: deptEng._id,
        designationId: desigPM._id,
        managerId: empHaroon._id,
        employeeCode: "APX-002",
        joiningDate: new Date("2024-03-15"),
        salary: 2371500,
        salaryType: "monthly",
        employmentType: "full_time",
        status: "active",
        phone: "+92 321 7654321",
        address: "Gulberg Tech Avenue, Lahore, Pakistan",
        emergencyContact: {
            name: "Tariq Ahmed",
            relation: "Brother",
            phone: "+92 321 4455667",
        },
    });

    const empMehammad = await Employee.create({
        tenantId: "apex-global",
        userId: userMehammad._id,
        departmentId: deptEng._id,
        designationId: desigDev._id,
        managerId: empAli._id,
        employeeCode: "APX-003",
        joiningDate: new Date("2024-06-01"),
        salary: 1729800,
        salaryType: "monthly",
        employmentType: "full_time",
        status: "active",
        phone: "+92 333 9876543",
        address: "DHA Phase 5, Lahore, Pakistan",
        emergencyContact: {
            name: "Zubair Ali",
            relation: "Father",
            phone: "+92 333 1122334",
        },
    });

    // Update user employeeId references
    userHaroon.employeeId = empHaroon._id;
    await userHaroon.save();

    userAli.employeeId = empAli._id;
    await userAli.save();

    userMehammad.employeeId = empMehammad._id;
    await userMehammad.save();

    console.log("Seeded 3 users & employee profiles for Apex Global Technologies.");

    // Seed Active Free Subscription
    await Subscription.create({
        tenantId: "apex-global",
        planId: freePlan._id,
        status: "active",
        billingCycle: "monthly",
        startDate: new Date(),
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    // Seed CRM Customers & Prospects
    const clientFintech = await Customer.create({
        tenantId: "apex-global",
        name: "FinTech Global Partners",
        email: "partnerships@fintechglobal.io",
        phone: "+1-617-555-0199",
        company: "FinTech Global Partners Inc.",
        address: "One Financial Center, Boston, MA",
        type: "customer",
        status: "active",
        assignedTo: userAli._id,
        tags: ["enterprise", "banking", "cloud"],
    });

    const clientOmni = await Customer.create({
        tenantId: "apex-global",
        name: "OmniCloud Systems",
        email: "inquiries@omnicloud.dev",
        phone: "+1-415-555-0142",
        company: "OmniCloud Systems LLC",
        address: "500 Howard St, San Francisco, CA",
        type: "lead",
        status: "active",
        assignedTo: userAli._id,
        tags: ["saas", "api-gateway"],
    });

    // Seed CRM Deals
    await Deal.create([
        {
            tenantId: "apex-global",
            title: "Cloud Infrastructure Modernization",
            customerId: clientFintech._id,
            assignedTo: userAli._id,
            value: 23715000,
            currency: "PKR",
            stage: "negotiation",
            expectedCloseDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            probability: 80,
        },
        {
            tenantId: "apex-global",
            title: "OmniCloud API Gateway Integration",
            customerId: clientOmni._id,
            assignedTo: userAli._id,
            value: 11718000,
            currency: "PKR",
            stage: "proposal",
            expectedCloseDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
            probability: 60,
        },
        {
            tenantId: "apex-global",
            title: "Banking Microservices Core Deployment",
            customerId: clientFintech._id,
            assignedTo: userHaroon._id,
            value: 33480000,
            currency: "PKR",
            stage: "won",
            expectedCloseDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            probability: 100,
        },
    ]);

    // Seed Real-World Software Projects
    const projCloudMigration = await Project.create({
        tenantId: "apex-global",
        name: "Cloud Native Core Migration",
        description: "Enterprise containerization and Kubernetes cluster deployment for high-availability microservices architecture.",
        managerId: userAli._id,
        clientId: clientFintech._id,
        teamMembers: [empHaroon._id, empAli._id, empMehammad._id],
        startDate: new Date("2026-08-01"),
        endDate: new Date("2026-12-15"),
        deadline: new Date("2026-12-15"),
        budget: 20925000,
        status: "active",
        priority: "high",
        progress: 68,
        tags: ["kubernetes", "microservices", "aws", "docker"],
    });

    const projApiGateway = await Project.create({
        tenantId: "apex-global",
        name: "Mobile Client API Gateway",
        description: "GraphQL and WebSocket real-time gateway powering next-generation iOS and Android customer applications.",
        managerId: userAli._id,
        clientId: clientOmni._id,
        teamMembers: [empAli._id, empMehammad._id],
        startDate: new Date("2026-09-01"),
        endDate: new Date("2026-11-30"),
        deadline: new Date("2026-11-30"),
        budget: 12555000,
        status: "active",
        priority: "medium",
        progress: 42,
        tags: ["graphql", "websockets", "nodejs", "security"],
    });

    const projSecurityAudit = await Project.create({
        tenantId: "apex-global",
        name: "Enterprise Security Audit & Compliance",
        description: "SOC2 Type II compliance framework implementation, automated penetration testing, and zero-trust authentication.",
        managerId: userHaroon._id,
        clientId: clientFintech._id,
        teamMembers: [empHaroon._id, empAli._id],
        startDate: new Date("2026-10-15"),
        endDate: new Date("2027-01-31"),
        deadline: new Date("2027-01-31"),
        budget: 10602000,
        status: "planning",
        priority: "critical",
        progress: 15,
        tags: ["soc2", "security", "zero-trust", "vault"],
    });

    // Seed Tasks
    await Task.create([
        {
            tenantId: "apex-global",
            projectId: projCloudMigration._id,
            title: "Implement Distributed Rate Limiter & Token Bucket in Redis",
            description: "Build atomic sliding-window rate limiting middleware for public API endpoints.",
            assigneeId: empMehammad._id,
            reporterId: empAli._id,
            status: "in_progress",
            priority: "high",
            estimatedHours: 16,
            dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            projectId: projCloudMigration._id,
            title: "Configure Multi-Region Kubernetes Ingress & TLS Automation",
            description: "Deploy ingress-nginx with automated cert-manager Let's Encrypt renewal.",
            assigneeId: empHaroon._id,
            reporterId: empAli._id,
            status: "review",
            priority: "critical",
            estimatedHours: 24,
            dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            projectId: projApiGateway._id,
            title: "Build JWT & Refresh Token Rotation Pipeline in API Gateway",
            description: "Enforce cryptographic SHA-256 token hashing and instant invalidation on logout.",
            assigneeId: empMehammad._id,
            reporterId: empAli._id,
            status: "todo",
            priority: "high",
            estimatedHours: 12,
            dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            projectId: projSecurityAudit._id,
            title: "Run Automated Penetration Test on Auth Handlers",
            description: "Verify OWASP top 10 compliance on all authentication and password reset controllers.",
            assigneeId: empAli._id,
            reporterId: empHaroon._id,
            status: "in_progress",
            priority: "medium",
            estimatedHours: 8,
            dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            projectId: projApiGateway._id,
            title: "Finalize GraphQL Schema Documentation & Type Definitions",
            description: "Generate Apollo federation schemas and export Postman collections for client engineers.",
            assigneeId: empMehammad._id,
            reporterId: empAli._id,
            status: "done",
            priority: "low",
            estimatedHours: 6,
            dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
    ]);

    // Seed Attendance Records for the current week
    const now = new Date();
    for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
        const attDate = new Date(now);
        attDate.setDate(attDate.getDate() - dayOffset);
        attDate.setHours(0, 0, 0, 0);

        const checkInTime = new Date(attDate);
        checkInTime.setHours(9, 0, 0, 0);
        const checkOutTime = new Date(attDate);
        checkOutTime.setHours(18, 0, 0, 0);

        for (const emp of [empHaroon, empAli, empMehammad]) {
            try {
                await Attendance.create({
                    tenantId: "apex-global",
                    employeeId: emp._id,
                    date: attDate,
                    checkIn: checkInTime,
                    checkOut: checkOutTime,
                    totalHours: 9,
                    status: "present",
                    notes: "On-site office schedule.",
                });
            } catch (_) {}
        }
    }

    // Seed Leaves
    await Leave.create([
        {
            tenantId: "apex-global",
            employeeId: empMehammad._id,
            leaveType: "annual",
            startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
            endDate: new Date(Date.now() + 13 * 24 * 60 * 60 * 1000),
            totalDays: 3,
            reason: "Annual family vacation trip.",
            status: "approved",
            approvedBy: userHaroon._id,
        },
        {
            tenantId: "apex-global",
            employeeId: empAli._id,
            leaveType: "casual",
            startDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            endDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
            totalDays: 1,
            reason: "Personal relocation assistance.",
            status: "pending",
        },
    ]);

    // Seed Payroll Records
    await Payroll.create([
        {
            tenantId: "apex-global",
            employeeId: empHaroon._id,
            month: 10,
            year: 2026,
            basicSalary: 3487500,
            allowances: 279000,
            deductions: 139500,
            overtimePay: 0,
            totalDaysWorked: 22,
            totalLeaves: 0,
            netSalary: 3627000,
            status: "paid",
            paidAt: new Date(),
        },
        {
            tenantId: "apex-global",
            employeeId: empAli._id,
            month: 10,
            year: 2026,
            basicSalary: 2371500,
            allowances: 223200,
            deductions: 97650,
            overtimePay: 55800,
            totalDaysWorked: 22,
            totalLeaves: 0,
            netSalary: 2552850,
            status: "paid",
            paidAt: new Date(),
        },
        {
            tenantId: "apex-global",
            employeeId: empMehammad._id,
            month: 10,
            year: 2026,
            basicSalary: 1729800,
            allowances: 167400,
            deductions: 69750,
            overtimePay: 83700,
            totalDaysWorked: 22,
            totalLeaves: 0,
            netSalary: 1911150,
            status: "paid",
            paidAt: new Date(),
        },
    ]);

    // Seed Finance Transactions & Invoices
    await FinanceTx.create([
        {
            tenantId: "apex-global",
            type: "income",
            category: "Client Milestone",
            description: "Cloud Native Core Phase 1 delivery payment from FinTech Global",
            amount: 20925000,
            currency: "PKR",
            transactionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            paymentMethod: "bank_transfer",
            reference: "TXN-FIN-9921",
            status: "completed",
            createdBy: userHaroon._id,
        },
        {
            tenantId: "apex-global",
            type: "expense",
            category: "Payroll & Salaries",
            description: "Monthly staff engineering payroll settlement",
            amount: 8091000,
            currency: "PKR",
            transactionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            paymentMethod: "bank_transfer",
            reference: "TXN-PAY-1002",
            // ≈ combined October payroll nets (PKR)
            status: "completed",
            createdBy: userHaroon._id,
        },
        {
            tenantId: "apex-global",
            type: "expense",
            category: "Cloud Infrastructure",
            description: "AWS multi-region Kubernetes cluster & Atlas hosting",
            amount: 669600,
            currency: "PKR",
            transactionDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            paymentMethod: "card",
            reference: "TXN-AWS-3310",
            status: "completed",
            createdBy: userAli._id,
        },
    ]);

    await Invoice.create([
        {
            tenantId: "apex-global",
            invoiceNumber: "INV-2026-001",
            customerName: "FinTech Global Partners Inc.",
            customerEmail: "partnerships@fintechglobal.io",
            items: [
                { description: "Microservices Containerization & Migration", quantity: 1, unitPrice: 13950000 },
                { description: "Multi-Region Redis & Kubernetes Setup", quantity: 1, unitPrice: 6975000 },
            ],
            currency: "PKR",
            subtotal: 20925000,
            tax: 0,
            total: 20925000,
            issueDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
            dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            status: "paid",
            paidAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            notes: "Wire transfer received via Standard Chartered Corporate.",
            createdBy: userHaroon._id,
        },
        {
            tenantId: "apex-global",
            invoiceNumber: "INV-2026-002",
            customerName: "OmniCloud Systems LLC",
            customerEmail: "inquiries@omnicloud.dev",
            items: [
                { description: "GraphQL Client Gateway Design & PoC", quantity: 1, unitPrice: 9765000 },
            ],
            currency: "PKR",
            subtotal: 9765000,
            tax: 0,
            total: 9765000,
            issueDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
            dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
            status: "sent",
            sentAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
            notes: "Net 20 payment terms.",
            createdBy: userAli._id,
        },
    ]);

    // Seed Recruitment
    const jobDevOps = await JobOpening.create({
        tenantId: "apex-global",
        title: "Senior DevOps & Cloud Platform Engineer",
        departmentId: deptEng._id,
        designationId: desigDev._id,
        description: "Join our core infrastructure team building automated Kubernetes platforms and CI/CD pipelines.",
        requirements: "5+ years with Docker, Kubernetes, Terraform, Prometheus, and AWS/GCP.",
        employmentType: "full_time",
        location: "Hybrid - Lahore / Remote",
        salaryMin: 1534500,
        salaryMax: 2232000,
        status: "open",
        vacancies: 2,
        createdBy: userHaroon._id,
    });

    const cand1 = await Candidate.create({
        tenantId: "apex-global",
        firstName: "Kashif",
        lastName: "Rauf",
        email: "kashif.rauf.devops@gmail.com",
        phone: "+92 301 4455667",
        address: "Islamabad, Pakistan",
        skills: ["Kubernetes", "Terraform", "CI/CD", "AWS", "Prometheus"],
        experienceYears: 6,
    });

    const cand2 = await Candidate.create({
        tenantId: "apex-global",
        firstName: "Ayesha",
        lastName: "Malik",
        email: "ayesha.malik.sre@gmail.com",
        phone: "+92 322 8899001",
        address: "Lahore, Pakistan",
        skills: ["Docker", "Linux Kernel", "Go", "Helm", "Distributed Systems"],
        experienceYears: 5,
    });

    await Application.create([
        {
            tenantId: "apex-global",
            candidateId: cand1._id,
            jobOpeningId: jobDevOps._id,
            coverLetter: "Excited to apply. I have managed multi-cluster Kubernetes on AWS with 99.99% uptime.",
            status: "screening",
            notes: "Impressive infrastructure background. Proceed with technical screen.",
        },
        {
            tenantId: "apex-global",
            candidateId: cand2._id,
            jobOpeningId: jobDevOps._id,
            coverLetter: "Deep experience writing Go controllers and optimizing Terraform state automation.",
            status: "interview",
            notes: "System design interview scheduled with Principal Architect.",
        },
    ]);

    // Seed Inventory (Warehouse, Category, Supplier, Products)
    const wh = await Warehouse.create({
        tenantId: "apex-global",
        name: "Central Server Operations Lab",
        code: "WH-TECH-01",
        address: "Executive Tech Hub, Building C, Lahore",
        managerId: userAli._id,
        isActive: true,
    });

    const catHw = await Category.create({
        tenantId: "apex-global",
        name: "Enterprise Hardware & Networking",
        description: "Rack servers, firewalls, and network switching equipment.",
    });

    const supTech = await Supplier.create({
        tenantId: "apex-global",
        name: "Silicon Infrastructure Ltd",
        contactPerson: "David Miller",
        email: "orders@siliconinfraltd.com",
        phone: "+1-408-555-0120",
        address: "San Jose, CA",
    });

    await Product.create([
        {
            tenantId: "apex-global",
            name: "Dell PowerEdge R750 2U Rack Server",
            sku: "SRV-DELL-R750",
            description: "Dual Intel Xeon Gold 6330, 256GB ECC RAM, 4x 1.92TB NVMe SSD.",
            categoryId: catHw._id,
            warehouseId: wh._id,
            supplierId: supTech._id,
            unitPrice: 2371500,
            costPrice: 1897200,
            quantity: 4,
            lowStockAlert: 2,
            unit: "unit",
            isActive: true,
        },
        {
            tenantId: "apex-global",
            name: "Cisco Catalyst 9300 48-Port 10GbE Switch",
            sku: "NET-CSCO-9300",
            description: "High-density enterprise distribution switch with modular uplinks.",
            categoryId: catHw._id,
            warehouseId: wh._id,
            supplierId: supTech._id,
            unitPrice: 1171800,
            costPrice: 948600,
            quantity: 8,
            lowStockAlert: 3,
            unit: "unit",
            isActive: true,
        },
    ]);

    // Seed Team Chat (Direct Conversations)
    const convHaroonAli = await Conversation.create({
        tenantId: "apex-global",
        type: "direct",
        participants: [userHaroon._id, userAli._id],
        lastMessage: "Review the Kubernetes ingress config when you have a moment.",
        lastMessageAt: new Date(Date.now() - 10 * 60 * 1000),
        createdBy: userHaroon._id,
    });

    await Message.create([
        {
            tenantId: "apex-global",
            conversationId: convHaroonAli._id,
            senderId: userHaroon._id,
            content: "Welcome Ali. Let's make sure the Cloud Native Core deliverables remain ahead of schedule.",
            messageType: "text",
            readBy: [userHaroon._id, userAli._id],
            createdAt: new Date(Date.now() - 60 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            conversationId: convHaroonAli._id,
            senderId: userAli._id,
            content: "Thank you Haroon. The team has made great progress on sprint tasks.",
            messageType: "text",
            readBy: [userHaroon._id, userAli._id],
            createdAt: new Date(Date.now() - 30 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            conversationId: convHaroonAli._id,
            senderId: userHaroon._id,
            content: "Review the Kubernetes ingress config when you have a moment.",
            messageType: "text",
            readBy: [userHaroon._id],
            createdAt: new Date(Date.now() - 10 * 60 * 1000),
        },
    ]);

    const convAliMehammad = await Conversation.create({
        tenantId: "apex-global",
        type: "direct",
        participants: [userAli._id, userMehammad._id],
        lastMessage: "Redis token bucket implementation is 90% ready.",
        lastMessageAt: new Date(Date.now() - 5 * 60 * 1000),
        createdBy: userAli._id,
    });

    await Message.create([
        {
            tenantId: "apex-global",
            conversationId: convAliMehammad._id,
            senderId: userAli._id,
            content: "Hey Mehammad, how is the Redis rate limiter coming along?",
            messageType: "text",
            readBy: [userAli._id, userMehammad._id],
            createdAt: new Date(Date.now() - 25 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            conversationId: convAliMehammad._id,
            senderId: userMehammad._id,
            content: "Redis token bucket implementation is 90% ready. Running test cases now.",
            messageType: "text",
            readBy: [userAli._id, userMehammad._id],
            createdAt: new Date(Date.now() - 5 * 60 * 1000),
        },
    ]);

    const convHaroonMehammad = await Conversation.create({
        tenantId: "apex-global",
        type: "direct",
        participants: [userHaroon._id, userMehammad._id],
        lastMessage: "Great job on the auth rate limiter unit tests.",
        lastMessageAt: new Date(Date.now() - 2 * 60 * 1000),
        createdBy: userHaroon._id,
    });

    await Message.create([
        {
            tenantId: "apex-global",
            conversationId: convHaroonMehammad._id,
            senderId: userHaroon._id,
            content: "Hi Mehammad, how are the new endpoints performing under load?",
            messageType: "text",
            readBy: [userHaroon._id, userMehammad._id],
            createdAt: new Date(Date.now() - 15 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            conversationId: convHaroonMehammad._id,
            senderId: userMehammad._id,
            content: "Latency is below 15ms across all benchmarks. Everything is running smooth.",
            messageType: "text",
            readBy: [userHaroon._id, userMehammad._id],
            createdAt: new Date(Date.now() - 5 * 60 * 1000),
        },
        {
            tenantId: "apex-global",
            conversationId: convHaroonMehammad._id,
            senderId: userHaroon._id,
            content: "Great job on the auth rate limiter unit tests.",
            messageType: "text",
            readBy: [userHaroon._id, userMehammad._id],
            createdAt: new Date(Date.now() - 2 * 60 * 1000),
        },
    ]);

    await conn1.close();
    console.log("Successfully seeded rich software data into tenant_apex_global!");

    // 7. Create Tenant 2: Nexis Systems (Empty Tenant)
    console.log("-> Creating Tenant 2: Nexis Systems (Empty)...");
    const tenant2 = await Tenant.create({
        tenantId: "nexis-systems",
        companyName: "Nexis Systems",
        slug: "nexis-systems",
        databaseName: "tenant_nexis_systems",
        status: "active",
        plan: "free",
    });

    // Initialize clean empty database for tenant 2
    const conn2 = await getTenantConn("tenant_nexis_systems");
    await conn2.createCollection("users");
    await conn2.close();
    console.log("Created Tenant 2 record in platform_db:", tenant2.slug);

    console.log("=== RESET & SEEDING COMPLETED WITH 100% SUCCESS ===");
    process.exit(0);
};

run().catch((err) => {
    console.error("Migration/Seeding Error:", err);
    process.exit(1);
});
