# Deploy Runbook (Local Docker / Staging)

## Preconditions

- [ ] `backend/.env` filled (Mongo, JWT, MFA key, Redis, Stripe, Gemini, R2 as needed)
- [ ] Docker Desktop running with enough free disk (prefer data on `D:\DockerData`)
- [ ] TLS certs present under `deployment/certs/` for the `tls-proxy` profile

## Bring-up order

```bash
# From repo root (this PC maps host 8082 → container 8080)
set PORT=8082
docker compose up -d redis
docker compose up -d backend worker
docker compose --profile tls-proxy up -d proxy
```

## Gates before calling it “up”

```bash
curl http://127.0.0.1:8082/health
curl http://127.0.0.1:8082/ready
node scripts/checkOpsHealth.js
```

HTTPS (self-signed local):

```bash
curl -k https://127.0.0.1/ready
```

## Worker flags

| Process | `ENABLE_BULLMQ` | `ENABLE_BULLMQ_WORKERS` |
|---------|-----------------|-------------------------|
| API (`erp_backend`) | `true` (enqueue) | `false` |
| Worker (`erp_worker`) | n/a / true | `true` |

Compose already sets worker `ENABLE_BULLMQ_WORKERS=true` and points `REDIS_URL` at the compose Redis service.

## Rollback

```bash
docker compose up -d --force-recreate backend worker
# or re-tag / redeploy the previous image digest
```

## After deploy smoke

```bash
# Requires SMOKE_* env vars — see docs/SECRETS_ROTATION_CHECKLIST.md
npm --prefix backend run smoke:stageD
```
