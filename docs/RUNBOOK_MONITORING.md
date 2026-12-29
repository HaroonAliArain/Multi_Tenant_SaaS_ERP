# Monitoring & Alerting Runbook (Stage D)

Lightweight ops monitoring for this ERP — no paid APM required.

## Probes

| Endpoint | Purpose |
|----------|---------|
| `GET /health` | Process liveness |
| `GET /ready` | Mongo required; Redis required when BullMQ is enabled |
| `GET /ops/status` | Detailed mongo/redis/queue counts (protect with `OPS_STATUS_TOKEN` in production) |

### Examples

```bash
curl -s http://127.0.0.1:8082/health
curl -s http://127.0.0.1:8082/ready
curl -s -H "x-ops-token: $OPS_STATUS_TOKEN" http://127.0.0.1:8082/ops/status
node scripts/checkOpsHealth.js
```

Optional webhook on failure:

```bash
export OPS_ALERT_WEBHOOK_URL="https://hooks.slack.com/services/..."
export OPS_MAX_FAILED_JOBS=25
node scripts/checkOpsHealth.js
```

Schedule with Windows Task Scheduler or cron every 1–5 minutes.

## What to alert on

1. `/ready` returns **503** for > 2 minutes → API/DB/Redis incident  
2. `queues.failedTotal` above budget → inspect worker logs (`docker logs erp_worker`)  
3. Container restart loops → `docker ps` + `docker logs erp_backend`  
4. Stripe webhook spikes of 400 → signing secret mismatch  

## Logs

Winston emits JSON to stdout. In Docker:

```bash
docker logs -f erp_backend
docker logs -f erp_worker
```

Ship container logs to any log drain (Better Stack, Papertrail, CloudWatch) if you need retention/search.

## Worker note

The API process usually has `ENABLE_BULLMQ_WORKERS=false`. Queue processing happens in `erp_worker`. `/ops/status` reports queue depths from Redis even when checked on the API container.
