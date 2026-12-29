# DevOps, Backups, and Production Configuration

## 0. Monitoring & ops probes (Stage D)

- `GET /health` — process liveness  
- `GET /ready` — Mongo required; Redis required when BullMQ is enabled  
- `GET /ops/status` — queue depths + dependency detail (`x-ops-token` when `OPS_STATUS_TOKEN` is set; required in production)  
- Script: `node scripts/checkOpsHealth.js`  
- Docs: `docs/RUNBOOK_MONITORING.md`, `docs/RUNBOOK_DEPLOY.md`, `docs/RUNBOOK_INCIDENTS.md`, `docs/SECRETS_ROTATION_CHECKLIST.md`

## 1. Database backups and recovery

The application stores tenant databases using each tenant record's `databaseName`; do not derive a database name from its MongoDB `_id` or `tenantId`. MongoDB Atlas automated backups/PITR remain recommended as an independent recovery layer.

### Encrypted Cloudflare R2 backups

The backup task streams every platform and registered tenant collection as Extended JSON Lines, compresses it, and encrypts it with AES-256-GCM before upload. The manifest is encrypted too. The backup includes collection index definitions and preserves BSON values such as ObjectIds and dates. Temporary local files are removed when the task finishes.

Configure these values in `backend/.env` before running a backup:

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_BACKUP_PREFIX` (defaults to `erp-backups`)
- `BACKUP_ENCRYPTION_KEY` (64 hex characters / 32 random bytes)
- `BACKUP_SCHEDULE_UTC_HOUR` (0-23, defaults to 2)

Generate a key with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep the encryption key in a secret manager, separate from MongoDB and R2. Losing or changing the key makes existing backups unreadable; key rotation needs an explicit migration plan. Configure an R2 bucket lifecycle rule for the `erp-backups/` prefix to enforce retention. The application does not delete older remote backups.

Run one backup manually:

```bash
npm run backup
```

The scheduled backup container is opt-in. It runs once per day at the configured UTC hour:

```bash
docker compose --profile backups up -d backup
docker compose logs -f backup
```

The scheduler waits until the next configured run time after it starts. It does not contact R2 until a backup is due.

### Restore to fresh databases

Restores never use `MONGODB_URI` implicitly. Set `RESTORE_TARGET_MONGODB_URI` to a separate target deployment and provide a new target prefix:

```powershell
$env:RESTORE_TARGET_MONGODB_URI = 'mongodb://127.0.0.1:27017/erp_restore_test'
npm run restore -- <backup-id> erp_restore_test_<unique-suffix>
```

For local restores, both the target URI database name and target prefix must contain `test`. The restore creates new databases named `<target-prefix>_1`, `<target-prefix>_2`, and so on, refuses non-empty destinations, restores BSON values/indexes, and remaps tenant `databaseName` values. It does not overwrite existing databases or switch production traffic to the restored data.

Non-local restores require all three explicit confirmations: `RESTORE_ALLOW_NONLOCAL=true`, `RESTORE_CONFIRM_BACKUP_ID` equal to the selected backup ID, and `RESTORE_CONFIRM_TARGET_PREFIX` equal to the requested target prefix. Validate the new databases and perform any production cutover separately.

The backup round-trip integration test uses fake R2 storage and a unique local MongoDB test database; it does not require R2 credentials:

```powershell
$env:MONGODB_TEST_URI = 'mongodb://127.0.0.1:27017/erp_backup_verification_test'
node --test backend/tests/unit/cloudBackup.integration.test.js
```

The test rejects non-local MongoDB hosts and removes only its generated test databases.

## 2. Docker Compose services

- `backend`: Express API, with its host port bound to loopback.
- `worker`: persistent BullMQ workers; the subscription reconciliation job is scheduled hourly. Payroll processing is not automatically scheduled.
- `redis`: persistent Redis for queues; `noeviction` avoids silently evicting BullMQ jobs under memory pressure.
- `backup`: optional daily encrypted R2 backup scheduler, enabled with the `backups` profile.
- `proxy`: optional Nginx TLS reverse proxy, enabled with the `tls-proxy` profile.
- `mongo`: optional local MongoDB service for development.

The API is available locally on `http://127.0.0.1:8080` without the proxy. Redis is bound to `127.0.0.1:6379`, not a public interface. The backend and worker still require their MongoDB and Redis configuration in `backend/.env`.

### HTTPS reverse proxy

Place a certificate chain at `deployment/certs/fullchain.pem` and its private key at `deployment/certs/privkey.pem`. The certificate should cover the production hostname(s), including wildcard subdomains if used. That directory is git-ignored.

Start the proxy profile:

```bash
docker compose --profile tls-proxy up -d proxy
```

The Nginx config redirects HTTP to HTTPS, proxies API traffic, forwards client IP/protocol headers, and supports Socket.IO upgrades. The Express app trusts one proxy hop in production so client IP-based middleware works. No certificate, domain, DNS, or live deployment is provisioned by this repository.

## 3. Continuous integration

`.github/workflows/ci.yml` runs:

- Full backend tests on Node.js 20 and 22 with a local MongoDB service.
- Frontend production build, mocked UI Cypress workflows, and isolated API-backed Cypress journeys.
- Backend and frontend dependency audits that fail on high-severity findings.

Run the same primary checks locally:

```bash
npm --prefix backend test
npm --prefix backend audit --audit-level=high
npm --prefix frontend run build
npm --prefix frontend audit --audit-level=high
npm --prefix frontend run e2e:run
```

The API-backed Cypress runner provisions its own unique local-only test databases and cleans only those databases after the run.
