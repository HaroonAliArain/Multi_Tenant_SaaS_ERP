import mongoose from "mongoose";
import env from "../src/config/env.js";
import Tenant from "../src/modules/tenant/models/tenantModel.js";

const suffix = process.env.CYPRESS_TEST_SUFFIX || "";
const platformDatabaseName = `erp_cypress_${suffix}`;
const tenantDatabaseName = `tenant_cypress_${suffix}`;
const tenantId = `cypress-${suffix}`;

const cleanup = async () => {
    let uri;
    try {
        uri = new URL(env.mongodbUri);
    } catch {
        throw new Error("Refusing Cypress cleanup: invalid MongoDB URI.");
    }

    const databaseName = decodeURIComponent(uri.pathname.replace(/^\/+/, ""));
    if (
        !/^[a-f0-9]{12}$/.test(suffix)
        || !["127.0.0.1", "localhost"].includes(uri.hostname)
        || databaseName !== platformDatabaseName
        || !/^erp_cypress_[a-f0-9]{12}$/.test(platformDatabaseName)
        || !/^tenant_cypress_[a-f0-9]{12}$/.test(tenantDatabaseName)
    ) {
        throw new Error("Refusing Cypress cleanup: target is not a unique local test-only database.");
    }

    await mongoose.connect(env.mongodbUri);
    const tenant = await Tenant.findOne({ tenantId, databaseName: tenantDatabaseName });
    const tenantConnection = mongoose.createConnection(env.mongodbUri, {
        dbName: tenantDatabaseName,
    });
    await tenantConnection.asPromise();
    await tenantConnection.dropDatabase();
    await tenantConnection.close();
    if (tenant) {
        await Tenant.deleteOne({ _id: tenant._id });
    }
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    console.log("Removed only the unique local Cypress test databases created by this run.");
};

cleanup().catch(async (error) => {
    console.error("Cypress fixture cleanup failed:", error.message);
    await mongoose.disconnect().catch(() => undefined);
    process.exitCode = 1;
});
