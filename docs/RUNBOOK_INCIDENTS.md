# Incident Runbook (Stage D)

## API down / 5xx

1. `curl http://127.0.0.1:8082/health` and `/ready`
2. `docker ps` — confirm `erp_backend`, `erp_redis`, `erp_worker`
3. `docker logs --tail 100 erp_backend`
4. If Mongo down: check `MONGODB_URI` / Atlas status
5. Restart: `docker compose up -d backend` (set `PORT=8082` on this machine)

## Redis / queue backlog

1. `curl -H "x-ops-token: $OPS_STATUS_TOKEN" http://127.0.0.1:8082/ops/status`
2. Confirm `redis.label` is `up`
3. `docker logs --tail 100 erp_worker`
4. If worker unhealthy but logs say ready: process is fine; HTTP healthcheck is not used for workers
5. Restart worker: `docker compose up -d --force-recreate worker`

## Stripe webhook failures

1. Stripe Dashboard → Developers → Webhooks → recent deliveries
2. Confirm `STRIPE_WEBHOOK_SECRET` matches the endpoint
3. Unsigned local posts should return 400/401 (expected)
4. After secret rotation, restart backend and resend a test event

## MFA lockout / lost authenticator

1. Owner uses a one-time **recovery code** on the MFA challenge screen
2. If all codes lost: platform super-admin must reset MFA for that owner (re-enrollment required)
3. Never rotate `MFA_ENCRYPTION_KEY` to “fix” lockouts — it breaks every enrolled account

## Backup / restore emergency

Follow `docs/DEVOPS_BACKUP_DEPLOYMENT.md`.  
Restore only to an explicitly named non-production target (`RESTORE_TARGET_MONGODB_URI`).

## Tenant isolation suspicion

1. Run Stage D smoke isolation checks: `npm --prefix backend run smoke:stageD`
2. Confirm forged/peer tenant tokens cannot read another tenant’s employees
3. Review auth + tenantContext middleware logs for the request IDs/timestamps
