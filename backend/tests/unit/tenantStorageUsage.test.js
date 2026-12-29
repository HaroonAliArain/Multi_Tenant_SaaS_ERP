import assert from "node:assert/strict";
import test from "node:test";

import getTenantStorageUsageBytes, {
    bytesToMb,
} from "../../src/modules/subscriptions/services/tenantStorageUsageService.js";

test("bytesToMb rounds to two decimals", () => {
    assert.equal(bytesToMb(0), 0);
    assert.equal(bytesToMb(1024 * 1024), 1);
    assert.equal(bytesToMb(1.5 * 1024 * 1024), 1.5);
});

test("sums sized media across tenant collections and ignores missing size", async () => {
    const lean = (value) => ({ lean: async () => value });
    const tenantConnection = {
        models: {},
        model() {
            throw new Error("model should be cached on connection.models in this stub");
        },
    };

    // getTenantModel uses connection.models[name] || connection.model(...)
    const makeModel = (docs) => ({
        find: () => ({
            select: () => lean(docs),
        }),
    });

    tenantConnection.models.Employee = makeModel([
        {
            documents: [
                `cloudinary:${JSON.stringify({ publicId: "a", size: 2048 })}`,
                `cloudinary:${JSON.stringify({ publicId: "b" })}`,
                "legacy-url",
            ],
        },
    ]);
    tenantConnection.models.Invoice = makeModel([
        { attachment: { publicId: "inv", size: 4096 } },
    ]);
    tenantConnection.models.Expense = makeModel([
        { receipt: { publicId: "exp", size: 1024 } },
    ]);
    tenantConnection.models.PurchaseOrder = makeModel([
        { attachments: [{ size: 512 }, { size: 256 }] },
    ]);
    tenantConnection.models.Candidate = makeModel([
        { resumeMetadata: { publicId: "cv", size: 128 } },
    ]);

    // Bypass getTenantModel by patching: it will call connection.model if missing.
    // Our stubs are on models map, so getTenantModel should reuse them once schemas register.
    // Instead call the aggregator with a custom shim via monkeypatch of getTenantModel usage —
    // simplest path: override models and also provide model() that returns the stub.
    tenantConnection.model = (name) => tenantConnection.models[name];

    const bytes = await getTenantStorageUsageBytes(tenantConnection, "tenant-x");
    assert.equal(bytes, 2048 + 4096 + 1024 + 512 + 256 + 128);
});
