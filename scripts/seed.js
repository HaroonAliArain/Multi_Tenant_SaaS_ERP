import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Resolve backend dependencies dynamically
const require = createRequire(path.join(rootDir, "backend", "package.json"));
const mongoose = (await import(pathToFileURL(require.resolve("mongoose")).href)).default;
const bcrypt = (await import(pathToFileURL(require.resolve("bcryptjs")).href)).default;
const dotenv = (await import(pathToFileURL(require.resolve("dotenv")).href)).default;

dotenv.config({ path: path.join(rootDir, "backend", ".env") });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    console.error("❌ Error: MONGODB_URI is not defined in backend/.env");
    process.exit(1);
}

const getPlatformDbName = (uri) => {
    try {
        const parsed = new URL(uri);
        const pathname = parsed.pathname.replace(/^\//, "");
        return pathname || "platform_db";
    } catch {
        return "platform_db";
    }
};

const runSeed = async () => {
    console.log(`\n======================================================`);
    console.log(`🌱 Seeding Multi-Tenant SaaS ERP Platform & Demo Data`);
    console.log(`======================================================\n`);

    await mongoose.connect(MONGODB_URI);
    const platformDbName = getPlatformDbName(MONGODB_URI);
    const platformDb = mongoose.connection.useDb(platformDbName, { useCache: false }).db;

    try {
        // 1. Seed Super Admin in both 'admins' and 'superadmins' collections
        const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || "superadmin@erpplatform.com").toLowerCase().trim();
        const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || "Admin12345!";
        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(superAdminPassword, salt);

        // Update 'admins' collection (used by backend Admin model and adminLoginService)
        const adminsCol = platformDb.collection("admins");
        await adminsCol.updateOne(
            { email: superAdminEmail },
            {
                $set: {
                    firstName: "Platform",
                    lastName: "Super Admin",
                    email: superAdminEmail,
                    passwordHash: passwordHash,
                    password: passwordHash,
                    role: "super_admin",
                    isActive: true,
                    updatedAt: new Date(),
                },
                $setOnInsert: {
                    createdAt: new Date(),
                },
            },
            { upsert: true }
        );
        console.log(`✅ Super Admin synced in 'admins' collection: ${superAdminEmail}`);

        // Also update 'superadmins' collection for legacy compatibility
        const superAdminCol = platformDb.collection("superadmins");
        await superAdminCol.updateOne(
            { email: superAdminEmail },
            {
                $set: {
                    email: superAdminEmail,
                    password: passwordHash,
                    passwordHash: passwordHash,
                    name: "Platform Super Admin",
                    role: "SUPER_ADMIN",
                    updatedAt: new Date(),
                },
                $setOnInsert: {
                    createdAt: new Date(),
                },
            },
            { upsert: true }
        );
        console.log(`✅ Super Admin synced in 'superadmins' collection: ${superAdminEmail}`);

        // 2. Seed Subscription Plans
        const plansCol = platformDb.collection("plans");
        const defaultPlans = [
            {
                name: "Free Starter",
                slug: "free",
                description: "Ideal for early-stage startups and small teams",
                priceMonthly: 0,
                priceYearly: 0,
                features: ["up_to_5_employees", "basic_attendance", "task_management", "ai_preview"],
                limits: { maxEmployees: 5, maxStorageMb: 500 },
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                name: "Professional",
                slug: "pro",
                description: "Full-suite ERP for growing mid-sized organizations",
                priceMonthly: 49,
                priceYearly: 490,
                features: ["unlimited_employees", "payroll_automation", "finance_invoicing", "custom_roles", "ai_analytics"],
                limits: { maxEmployees: 100, maxStorageMb: 10240 },
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
            {
                name: "Enterprise",
                slug: "enterprise",
                description: "Custom compliance, dedicated support, and unlimited scale",
                priceMonthly: 199,
                priceYearly: 1990,
                features: ["unlimited_everything", "dedicated_db_tuning", "sla_guarantee", "audit_compliance", "custom_ai_models"],
                limits: { maxEmployees: 10000, maxStorageMb: 102400 },
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
        ];

        for (const plan of defaultPlans) {
            await plansCol.updateOne(
                { slug: plan.slug },
                { $set: plan },
                { upsert: true }
            );
        }
        console.log(`✅ Default Subscription Plans seeded (Free, Pro, Enterprise)`);

        // 3. Seed Demo Tenant
        const tenantsCol = platformDb.collection("tenants");
        const demoTenantSlug = "acme-corp";
        let demoTenant = await tenantsCol.findOne({ slug: demoTenantSlug });

        if (!demoTenant) {
            const tenantInsert = await tenantsCol.insertOne({
                name: "Acme Global Solutions",
                companyName: "Acme Global Solutions",
                tenantId: demoTenantSlug,
                slug: demoTenantSlug,
                databaseName: `tenant_acme_corp`,
                contactEmail: "contact@acmeglobal.com",
                plan: "pro",
                status: "active",
                createdAt: new Date(),
                updatedAt: new Date(),
            });
            demoTenant = { _id: tenantInsert.insertedId, slug: demoTenantSlug, name: "Acme Global Solutions", databaseName: "tenant_acme_corp" };
            console.log(`✅ Demo Tenant created: Acme Global Solutions (${demoTenantSlug})`);
        } else {
            await tenantsCol.updateOne(
                { _id: demoTenant._id },
                {
                    $set: {
                        tenantId: demoTenant.tenantId || demoTenantSlug,
                        companyName: demoTenant.companyName || "Acme Global Solutions",
                        databaseName: demoTenant.databaseName || `tenant_${demoTenant._id.toString()}`,
                        status: "active",
                    }
                }
            );
            demoTenant.databaseName = demoTenant.databaseName || `tenant_${demoTenant._id.toString()}`;
            console.log(`ℹ️ Demo Tenant exists & updated: ${demoTenant.name}`);
        }

        // 4. Seed Tenant Database with Mock Data
        const tenantDbName = `tenant_${demoTenant._id.toString()}`;
        const tenantDb = mongoose.connection.useDb(tenantDbName, { useCache: false }).db;
        console.log(`📦 Seeding Tenant Database (${tenantDbName})...`);

        // Departments
        const deptCol = tenantDb.collection("departments");
        const engineeringDept = await deptCol.findOneAndUpdate(
            { name: "Engineering" },
            { $set: { name: "Engineering", code: "ENG", tenantId: demoTenant._id.toString(), updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
            { upsert: true, returnDocument: "after" }
        );

        // Designations
        const desigCol = tenantDb.collection("designations");
        const leadDesig = await desigCol.findOneAndUpdate(
            { title: "Lead Software Architect" },
            { $set: { title: "Lead Software Architect", departmentId: engineeringDept._id, tenantId: demoTenant._id.toString(), updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
            { upsert: true, returnDocument: "after" }
        );

        // Users & Employees
        const usersCol = tenantDb.collection("users");
        const empCol = tenantDb.collection("employees");
        const demoUserPass = await bcrypt.hash("Password123!", salt);
        const ownerUserPass = await bcrypt.hash(superAdminPassword, salt);

        const tenantUsersToSeed = [
            {
                email: "admin@acmeglobal.com",
                passwordHash: demoUserPass,
                firstName: "Sarah",
                lastName: "Connor",
                name: "Sarah Connor (Tenant Admin)",
                employeeCode: "EMP-001",
                role: "company_owner",
            },
            {
                email: superAdminEmail, // engineerharoon129@gmail.com
                passwordHash: ownerUserPass,
                firstName: "Haroon",
                lastName: "Ali",
                name: "Haroon Ali (Workspace Owner)",
                employeeCode: "EMP-000",
                role: "company_owner",
            },
            {
                email: (process.env.SMTP_USER || "har33oon85ali@gmail.com").toLowerCase().trim(),
                passwordHash: ownerUserPass,
                firstName: "Haroon",
                lastName: "Ali",
                name: "Haroon Ali (Company Owner)",
                employeeCode: "EMP-002",
                role: "company_owner",
            },
        ];

        for (const u of tenantUsersToSeed) {
            await usersCol.updateOne(
                { email: u.email },
                {
                    $set: {
                        firstName: u.firstName,
                        lastName: u.lastName,
                        name: u.name,
                        email: u.email,
                        password: u.passwordHash,
                        passwordHash: u.passwordHash,
                        role: u.role,
                        tenantId: demoTenant._id.toString(),
                        isActive: true,
                        status: "active",
                        updatedAt: new Date(),
                    },
                    $setOnInsert: {
                        createdAt: new Date(),
                    },
                },
                { upsert: true }
            );

            const seededUser = await usersCol.findOne({ email: u.email });

            await empCol.updateOne(
                { email: u.email },
                {
                    $set: {
                        userId: seededUser._id,
                        tenantId: demoTenant._id.toString(),
                        name: `${u.firstName} ${u.lastName}`,
                        email: u.email,
                        employeeCode: u.employeeCode,
                        departmentId: engineeringDept._id,
                        designationId: leadDesig._id,
                        status: "active",
                        employmentType: "full-time",
                        joiningDate: new Date("2024-01-15"),
                        salary: { basic: 9500, allowances: 2000, deductions: 500 },
                        updatedAt: new Date(),
                    },
                    $setOnInsert: { createdAt: new Date() },
                },
                { upsert: true }
            );
            console.log(`   - Verified Tenant User: ${u.email} (Role: ${u.role})`);
        }

        console.log(`\n======================================================`);
        console.log(`🎉 Platform & Demo Database Seeding Complete!`);
        console.log(`🔑 Super Admin Login : ${superAdminEmail} / ${superAdminPassword}`);
        console.log(`🏢 Tenant Owner Login: admin@acmeglobal.com / Password123!`);
        console.log(`🏢 Personal Owner   : ${superAdminEmail} / ${superAdminPassword}`);
        console.log(`🏢 Workspace Slug   : ${demoTenantSlug}`);
        console.log(`======================================================\n`);

    } finally {
        await mongoose.disconnect();
    }
};

runSeed().catch((err) => {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
});
