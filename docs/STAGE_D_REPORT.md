# Stage D Completion Report

**Date:** 2026-12-15  
**Scope:** Production readiness — monitoring, secrets rotation, MFA/billing/isolation smoke, runbooks

## Delivered

| Item | Status | Location |
|------|--------|----------|
| Deeper readiness + ops status | Done | `backend/src/core/services/opsHealthService.js`, `GET /ready`, `GET /ops/status` |
| Ops probe script | Done | `scripts/checkOpsHealth.js` |
| Secrets rotation checklist | Done | `docs/SECRETS_ROTATION_CHECKLIST.md` |
| Stage D smoke script | Done | `backend/scripts/stageDSmoke.js` (`npm run smoke:stageD`) |
| Incident / deploy / monitoring runbooks | Done | `docs/RUNBOOK_*.md` |
| README Stage D section | Done | `README.md` |
| Smoke credential hygiene | Done | `stageAVerify.js` now requires `SMOKE_*` env (no hardcoded passwords) |

## How to verify on this PC

```bash
set PORT=8082
docker compose up -d redis backend worker
curl http://127.0.0.1:8082/ready
node scripts/checkOpsHealth.js

# Then with your smoke credentials set:
npm --prefix backend run smoke:stageD
```

## Verified on this machine (2026-12-15)

- `GET /ready` → mongo `up`, redis `up`, degraded `false`
- `node scripts/checkOpsHealth.js` → **ok: true** (health, ready, ops_status, queue failed budget)
- MFA unit suite → **7/7 passed**
- Live `smoke:stageD` against tenant data → set `SMOKE_TENANT_ID`, `SMOKE_OWNER_EMAIL`, `SMOKE_OWNER_PASSWORD` then run `npm --prefix backend run smoke:stageD` (credentials are env-only; not stored in repo)

## Remaining optional (not blocking Stage D close-out)

- Public staging hostname + Let’s Encrypt + Stripe webhook — scaffold ready in `docs/RUNBOOK_STAGING_PUBLIC.md` (needs your domain / host)
- Hosted log drain / uptime cron outside this machine  
- Stage E product extras (only if requested)
