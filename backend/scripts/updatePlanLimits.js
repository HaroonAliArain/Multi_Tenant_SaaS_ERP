import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const limitsBySlug = {
  free: { maxEmployees: 3, maxProjects: 5, maxStorage: 0.1 },
  starter: { maxEmployees: 10, maxProjects: 25, maxStorage: 10 },
  professional: { maxEmployees: 30, maxProjects: 100, maxStorage: 25 },
  enterprise: { maxEmployees: 50, maxProjects: 1000, maxStorage: 60 },
  "starter-yearly": { maxEmployees: 10, maxProjects: 25, maxStorage: 10 },
  "professional-yearly": { maxEmployees: 30, maxProjects: 100, maxStorage: 25 },
  "enterprise-yearly": { maxEmployees: 50, maxProjects: 1000, maxStorage: 60 },
};

const featuresBySlug = {
  free: [
    "Up to 3 team members",
    "100 MB document storage",
    "Core modules: Dashboard, Employees, Attendance, Leaves, Tasks, Chat, Reports",
    "Community support",
  ],
  starter: [
    "Up to 10 team members",
    "10 GB cloud storage",
    "Everything in Free",
    "Projects & Tasks collaboration",
    "CRM & sales deals pipeline",
    "Multi-warehouse inventory",
  ],
  professional: [
    "Up to 30 team members",
    "25 GB document storage",
    "Everything in Starter",
    "Payroll runs & payslips",
    "Finance ledger & PDF invoicing",
    "Recruitment ATS & interviews",
  ],
  enterprise: [
    "Up to 50 team members",
    "60 GB high-performance storage",
    "Everything in Professional",
    "AI Assistant module",
    "Priority support",
  ],
  "starter-yearly": [
    "Up to 10 team members",
    "10 GB cloud storage",
    "Everything in Free",
    "Projects, CRM & Inventory modules",
  ],
  "professional-yearly": [
    "Up to 30 team members",
    "25 GB document storage",
    "Everything in Starter",
    "Payroll, Finance & Recruitment modules",
  ],
  "enterprise-yearly": [
    "Up to 50 team members",
    "60 GB high-performance storage",
    "Everything in Professional",
    "AI Assistant module",
  ],
};

await mongoose.connect(process.env.MONGODB_URI);
const col = mongoose.connection.db.collection("subscriptionplans");
let modified = 0;

for (const [slug, limits] of Object.entries(limitsBySlug)) {
  const result = await col.updateOne(
    { slug },
    {
      $set: {
        limits,
        features: featuresBySlug[slug],
        updatedAt: new Date(),
      },
    }
  );
  modified += result.modifiedCount;
}

const after = await col.find({}).project({ slug: 1, name: 1, limits: 1 }).toArray();
console.log(JSON.stringify({ modified, after }, null, 2));
await mongoose.disconnect();
