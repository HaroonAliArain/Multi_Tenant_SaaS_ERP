import assert from "node:assert/strict";
import test from "node:test";

import requirePlanMin, {
    PLAN_TIERS,
    basePlanSlug,
} from "../../src/core/middleware/planFeatureMiddleware.js";

const run = (middleware, req) => new Promise((resolve, reject) => {
    Promise.resolve(middleware(req, {}, (error) => {
        if (error) {
            reject(error);
            return;
        }
        resolve();
    })).catch(reject);
});

test("basePlanSlug strips yearly suffix", () => {
    assert.equal(basePlanSlug("professional-yearly"), "professional");
    assert.equal(basePlanSlug("Enterprise"), "enterprise");
    assert.equal(basePlanSlug(""), "free");
});

test("allows tenants at or above the required tier", async () => {
    await run(requirePlanMin("starter"), {
        user: { role: "company_owner" },
        tenant: { plan: "starter" },
    });
    await run(requirePlanMin("starter"), {
        user: { role: "company_owner" },
        tenant: { plan: "professional-yearly" },
    });
    await run(requirePlanMin("enterprise"), {
        user: { role: "company_owner" },
        tenant: { plan: "enterprise" },
    });
});

test("blocks tenants below the required tier with PLAN_FEATURE_LOCKED", async () => {
    await assert.rejects(
        () => run(requirePlanMin("professional"), {
            user: { role: "company_owner" },
            tenant: { plan: "starter" },
        }),
        (error) => {
            assert.equal(error.statusCode, 403);
            assert.equal(error.code, "PLAN_FEATURE_LOCKED");
            assert.equal(error.errors.requiredPlan, "professional");
            assert.equal(error.errors.currentPlan, "starter");
            return true;
        }
    );

    await assert.rejects(
        () => run(requirePlanMin("starter"), {
            user: { role: "employee" },
            tenant: { plan: "free" },
        }),
        (error) => error.code === "PLAN_FEATURE_LOCKED"
    );
});

test("super_admin bypasses plan feature gates", async () => {
    await run(requirePlanMin("enterprise"), {
        user: { role: "super_admin" },
        tenant: { plan: "free" },
    });
});

test("PLAN_TIERS ladder matches product packaging", () => {
    assert.ok(PLAN_TIERS.free < PLAN_TIERS.starter);
    assert.ok(PLAN_TIERS.starter < PLAN_TIERS.professional);
    assert.ok(PLAN_TIERS.professional < PLAN_TIERS.enterprise);
});
