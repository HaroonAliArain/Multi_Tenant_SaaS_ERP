/**
 * Convert legacy USD-scale money fields to PKR across platform plans + all tenant DBs.
 * Rate: USD_TO_PKR_RATE (default 279).
 *
 * Heuristic: numeric fields below the threshold are treated as USD and multiplied.
 * Fields that look already converted (above threshold) are left unchanged.
 *
 * Usage (from repo root):
 *   node backend/scripts/convertAllMoneyToPkr.js
 */
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { subscriptionPlanSchema } from "../src/modules/subscriptions/models/subscriptionPlanModel.js";
import { USD_TO_PKR_RATE, usdToPkr } from "../src/core/utils/currency.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

const RATE = USD_TO_PKR_RATE;
const THRESHOLDS = {
  planPrice: 500,
  salary: 200000,
  payroll: 200000,
  budget: 500000,
  productPrice: 100000,
  dealValue: 500000,
  financeAmount: 500000,
  jobSalary: 200000,
};

const maybeConvert = (value, threshold) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n >= threshold) return null;
  return usdToPkr(n, RATE);
};

const convertCollection = async (db, collectionName, fieldMap) => {
  const col = db.collection(collectionName);
  const docs = await col.find({}).toArray();
  let updated = 0;

  for (const doc of docs) {
    const $set = {};
    for (const [field, threshold] of Object.entries(fieldMap)) {
      const next = maybeConvert(doc[field], threshold);
      if (next != null) $set[field] = next;
    }

    // Nested salary object support
    if (doc.salary && typeof doc.salary === "object") {
      for (const key of ["basic", "allowances", "deductions"]) {
        const next = maybeConvert(doc.salary[key], THRESHOLDS.salary);
        if (next != null) $set[`salary.${key}`] = next;
      }
    }

    if (doc.currency && String(doc.currency).toUpperCase() === "USD") {
      $set.currency = "PKR";
      for (const amountField of ["amount", "value", "total", "subtotal", "unitPrice", "costPrice"]) {
        if (doc[amountField] != null && $set[amountField] == null) {
          const next = maybeConvert(doc[amountField], 1) ?? usdToPkr(doc[amountField], RATE);
          if (Number.isFinite(next)) $set[amountField] = next;
        }
      }
      if (Array.isArray(doc.items)) {
        $set.items = doc.items.map((item) => ({
          ...item,
          unitPrice: maybeConvert(item.unitPrice, 1) ?? usdToPkr(item.unitPrice, RATE),
        }));
      }
    }

    if (Object.keys($set).length === 0) continue;
    await col.updateOne({ _id: doc._id }, { $set });
    updated += 1;
  }

  return updated;
};

const run = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required");

  await mongoose.connect(uri);
  console.log(`Connected. Converting at ${RATE} PKR per USD...`);

  const Plan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
  const plans = await Plan.find({}).lean();
  let planUpdates = 0;
  for (const plan of plans) {
    const next = maybeConvert(plan.price, THRESHOLDS.planPrice);
    if (next == null) continue;
    await Plan.updateOne({ _id: plan._id }, { $set: { price: next } });
    planUpdates += 1;
    console.log(`  plan ${plan.slug}: ${plan.price} → ${next}`);
  }
  console.log(`Platform plans updated: ${planUpdates}`);

  const Tenant = mongoose.connection.collection("tenants");
  const tenants = await Tenant.find({}).toArray();
  console.log(`Found ${tenants.length} tenant(s).`);

  for (const tenant of tenants) {
    const dbName = tenant.databaseName || `tenant_${tenant._id || tenant.tenantId}`;
    const tenantDb = mongoose.connection.client.db(dbName);
    console.log(`\nTenant DB: ${dbName}`);

    const results = {
      employees: await convertCollection(tenantDb, "employees", {
        salary: THRESHOLDS.salary,
      }),
      payrolls: await convertCollection(tenantDb, "payrolls", {
        basicSalary: THRESHOLDS.payroll,
        allowances: THRESHOLDS.payroll,
        deductions: THRESHOLDS.payroll,
        overtimePay: THRESHOLDS.payroll,
        netSalary: THRESHOLDS.payroll,
      }),
      projects: await convertCollection(tenantDb, "projects", {
        budget: THRESHOLDS.budget,
      }),
      products: await convertCollection(tenantDb, "products", {
        unitPrice: THRESHOLDS.productPrice,
        costPrice: THRESHOLDS.productPrice,
      }),
      deals: await convertCollection(tenantDb, "deals", {
        value: THRESHOLDS.dealValue,
      }),
      financetxes: await convertCollection(tenantDb, "financetransactions", {
        amount: THRESHOLDS.financeAmount,
      }),
      financeTransactions: await convertCollection(tenantDb, "financetransactions", {
        amount: THRESHOLDS.financeAmount,
      }),
      invoices: await convertCollection(tenantDb, "invoices", {
        subtotal: THRESHOLDS.financeAmount,
        total: THRESHOLDS.financeAmount,
        tax: THRESHOLDS.financeAmount,
      }),
      jobopenings: await convertCollection(tenantDb, "jobopenings", {
        salaryMin: THRESHOLDS.jobSalary,
        salaryMax: THRESHOLDS.jobSalary,
      }),
    };

    // Also try common alternate collection names
    results.payroll = await convertCollection(tenantDb, "payroll", {
      basicSalary: THRESHOLDS.payroll,
      allowances: THRESHOLDS.payroll,
      deductions: THRESHOLDS.payroll,
      overtimePay: THRESHOLDS.payroll,
      netSalary: THRESHOLDS.payroll,
    });
    results.jobOpenings = await convertCollection(tenantDb, "jobopenings", {
      salaryMin: THRESHOLDS.jobSalary,
      salaryMax: THRESHOLDS.jobSalary,
    });

    console.log("  updates:", JSON.stringify(results));
  }

  console.log("\nDone. Restart API/frontend and refresh employee/payroll/billing pages.");
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error);
  try { await mongoose.disconnect(); } catch { /* ignore */ }
  process.exit(1);
});
