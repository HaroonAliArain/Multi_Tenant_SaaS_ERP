/**
 * Stage D ops probe — polls /health, /ready, and /ops/status.
 *
 * Usage:
 *   node scripts/checkOpsHealth.js
 *
 * Env:
 *   API_BASE_URL=http://127.0.0.1:8082
 *   OPS_STATUS_TOKEN=...          (required if API enforces it)
 *   OPS_ALERT_WEBHOOK_URL=...     (optional POST JSON on failure)
 *   OPS_MAX_FAILED_JOBS=25        (warn/fail threshold)
 */
const API = process.env.API_BASE_URL || "http://127.0.0.1:8082";
const TOKEN = process.env.OPS_STATUS_TOKEN || "";
const WEBHOOK = process.env.OPS_ALERT_WEBHOOK_URL || "";
const MAX_FAILED = Number(process.env.OPS_MAX_FAILED_JOBS || 25);

const fetchJson = async (path, headers = {}) => {
    const res = await fetch(`${API}${path}`, {
        headers,
        signal: AbortSignal.timeout(15_000),
    });
    let body = null;
    try {
        body = await res.json();
    } catch {
        body = null;
    }
    return { status: res.status, body };
};

const postWebhook = async (payload) => {
    if (!WEBHOOK) return;
    try {
        await fetch(WEBHOOK, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(10_000),
        });
    } catch (error) {
        console.error(JSON.stringify({
            level: "warn",
            message: "Failed to post ops alert webhook",
            error: error.message,
        }));
    }
};

const main = async () => {
    const health = await fetchJson("/health");
    const ready = await fetchJson("/ready");
    const opsHeaders = TOKEN ? { "x-ops-token": TOKEN } : {};
    const ops = await fetchJson("/ops/status", opsHeaders);

    const failedJobs = ops.body?.data?.queues?.failedTotal ?? 0;
    const checks = [
        { name: "health", ok: health.status === 200 },
        { name: "ready", ok: ready.status === 200 && ready.body?.success === true },
        {
            name: "ops_status",
            ok: ops.status === 200 && ops.body?.success === true,
            detail: {
                mongo: ops.body?.data?.mongo?.label,
                redis: ops.body?.data?.redis?.label,
                failedJobs,
                degraded: ops.body?.data?.degraded,
            },
        },
        {
            name: "queue_failed_budget",
            ok: failedJobs <= MAX_FAILED,
            detail: { failedJobs, max: MAX_FAILED },
        },
    ];

    const ok = checks.every((check) => check.ok);
    const report = {
        ok,
        api: API,
        checkedAt: new Date().toISOString(),
        checks,
    };

    console.log(JSON.stringify(report, null, 2));

    if (!ok) {
        await postWebhook({
            text: `ERP ops check failed against ${API}`,
            report,
        });
        process.exitCode = 1;
    }
};

main().catch(async (error) => {
    const payload = {
        ok: false,
        api: API,
        error: error.message,
        checkedAt: new Date().toISOString(),
    };
    console.error(JSON.stringify(payload, null, 2));
    await postWebhook({ text: `ERP ops check crashed against ${API}`, report: payload });
    process.exitCode = 1;
});
