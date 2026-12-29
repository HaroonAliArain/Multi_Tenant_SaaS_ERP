import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/erp_test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: createOpenAiClient } = await import("../../src/modules/ai/services/openAiClient.js");
const { createAiService } = await import("../../src/modules/ai/services/aiService.js");
const { default: app } = await import("../../src/app.js");

test("Gemini client posts generateContent requests and returns generated content", async () => {
    let request;
    const generate = createOpenAiClient({
        apiKey: "test-key",
        model: "gemini-3.5-flash-lite",
        fetchImpl: async (url, options) => {
            request = { url, ...options };
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    candidates: [{ content: { parts: [{ text: "Generated answer" }] } }],
                }),
            };
        },
    });

    assert.equal(await generate({ system: "system", user: "prompt" }), "Generated answer");
    assert.equal(
        request.url,
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"
    );
    assert.equal(request.headers["X-goog-api-key"], "test-key");
    const body = JSON.parse(request.body);
    assert.equal(body.systemInstruction.parts[0].text, "system");
    assert.equal(body.contents[0].parts[0].text, "prompt");
});

test("Gemini client reports missing configuration without making a request", async () => {
    let called = false;
    const generate = createOpenAiClient({
        apiKey: "",
        fetchImpl: async () => { called = true; },
    });

    await assert.rejects(
        generate({ system: "system", user: "prompt" }),
        (error) => error.code === "AI_NOT_CONFIGURED" && error.statusCode === 503
    );
    assert.equal(called, false);
});

test("AI report uses tenant-scoped aggregate metrics, not employee records", async () => {
    const filters = [];
    const stubModel = {
        countDocuments: async () => 0,
        aggregate: async () => [],
        find: () => ({
            select() { return this; },
            limit() { return this; },
            lean: async () => [],
        }),
    };
    const tenantConnection = {
        models: {
            Employee: {
                countDocuments: async (filter) => {
                    filters.push(filter);
                    return 3;
                },
                aggregate: async (pipeline) => {
                    filters.push(pipeline[0].$match);
                    return [{ _id: "active", count: 3 }];
                },
                find: stubModel.find,
            },
        },
        model() {
            return stubModel;
        },
    };
    const service = createAiService({
        generateText: async () => "Three employees are active.",
    });

    const result = await service.generateReport({
        tenantConnection,
        tenantId: "tenant-a",
        reportType: "employees",
    });

    assert.equal(result.report, "Three employees are active.");
    assert.deepEqual(filters.slice(0, 2), [{ tenantId: "tenant-a" }, { tenantId: "tenant-a" }]);
    assert.deepEqual(result.metrics.Employee, {
        total: 3,
        byStatus: { active: 3 },
    });
});

test("AI natural-language search escapes regex input and scopes every query to the tenant", async () => {
    const observed = [];
    const makeModel = (name) => ({
        find: (filter) => {
            observed.push({ name, filter });
            return {
                select() { return this; },
                limit() { return this; },
                lean: async () => [],
            };
        },
        countDocuments: async () => 0,
        aggregate: async () => [],
    });
    const tenantConnection = {
        models: {
            Employee: makeModel("Employee"),
            Project: makeModel("Project"),
            Task: makeModel("Task"),
            Customer: makeModel("Customer"),
            User: makeModel("User"),
            Department: makeModel("Department"),
        },
    };
    const service = createAiService({ generateText: async () => "No matches." });

    const result = await service.search({
        tenantConnection,
        tenantId: "tenant-a",
        query: ".*",
    });

    assert.equal(result.response, "No matches.");
    assert.equal(observed.length, 6);
    for (const { filter } of observed) {
        assert.equal(filter.tenantId, "tenant-a");
        const regexes = Object.entries(filter)
            .flatMap(([key, value]) => key === "$or"
                ? value.map((item) => Object.values(item)[0])
                : [value])
            .filter((value) => value instanceof RegExp);
        assert.ok(regexes.length > 0);
        assert.ok(regexes.every((regex) => regex.source === "\\.\\*"));
    }
});

test("all six AI API routes are mounted and require authentication", async () => {
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    try {
        const baseUrl = `http://127.0.0.1:${server.address().port}/api/ai`;
        const requests = [
            ["POST", "/chat"],
            ["POST", "/generate-report"],
            ["POST", "/generate-email"],
            ["POST", "/screen-resume"],
            ["GET", "/analytics"],
            ["POST", "/search"],
        ];

        for (const [method, path] of requests) {
            const response = await fetch(`${baseUrl}${path}`, {
                method,
                headers: method === "POST" ? { "content-type": "application/json" } : {},
                body: method === "POST" ? "{}" : undefined,
            });
            assert.equal(response.status, 401, `${method} ${path} should require authentication`);
        }
    } finally {
        server.close();
        await once(server, "close");
    }
});

