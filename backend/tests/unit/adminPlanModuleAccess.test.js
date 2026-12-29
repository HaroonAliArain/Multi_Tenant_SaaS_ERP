import assert from "node:assert/strict";
import test from "node:test";

import requirePlanMin from "../../src/core/middleware/planFeatureMiddleware.js";

/**
 * API-level contract: after an admin plan change, module routes must allow/deny
 * based on the tenant plan (same ladder as Sidebar / PlanGate).
 */
const run = (middleware, req) => new Promise((resolve, reject) => {
    Promise.resolve(middleware(req, {}, (error) => {
        if (error) {
            reject(error);
            return;
        }
        resolve();
    })).catch(reject);
});

const matrix = [
    { plan: "free", projects: false, payroll: false, ai: false },
    { plan: "starter", projects: true, payroll: false, ai: false },
    { plan: "professional", projects: true, payroll: true, ai: false },
    { plan: "enterprise", projects: true, payroll: true, ai: true },
    { plan: "professional-yearly", projects: true, payroll: true, ai: false },
];

for (const row of matrix) {
    test(`plan ${row.plan} unlocks the expected modules`, async () => {
        const req = {
            user: { role: "company_owner" },
            tenant: { plan: row.plan },
        };

        const tryGate = async (min) => {
            try {
                await run(requirePlanMin(min), req);
                return true;
            } catch (error) {
                assert.equal(error.code, "PLAN_FEATURE_LOCKED");
                return false;
            }
        };

        assert.equal(await tryGate("starter"), row.projects);
        assert.equal(await tryGate("professional"), row.payroll);
        assert.equal(await tryGate("enterprise"), row.ai);
    });
}
