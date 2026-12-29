# Secrets Rotation Checklist (Stage D)

Use this when rotating credentials for staging or production. Prefer rotating one secret family at a time and verifying `/health` + `/ready` after each change.

## Before you start

- [ ] Confirm you have console access to MongoDB, Redis, Stripe, Cloudinary, R2, SMTP, and Gemini.
- [ ] Put the API in a short maintenance window if rotating JWT or MFA encryption keys.
- [ ] Keep the previous secret available until the new one is verified (except where dual-key is impossible).

## Rotation matrix

| Secret | Where used | Safe rotation steps | Notes |
|--------|------------|---------------------|-------|
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Auth tokens | Set new secrets → restart API → users re-login | Active sessions invalidate immediately |
| `MFA_ENCRYPTION_KEY` | Owner/admin TOTP secrets at rest | **Do not rotate casually** | Existing MFA secrets become unreadable; force MFA reset / re-enroll for all owners & super admins |
| `STRIPE_SECRET_KEY` | Checkout + customer portal | Update env → restart → create a test checkout | Keep webhook secret in sync with Dashboard |
| `STRIPE_WEBHOOK_SECRET` | `/api/subscriptions/webhook` | Update Stripe endpoint signing secret → update env → restart → send test event | Unsigned posts must continue to fail |
| `REDIS_URL` / Upstash tokens | BullMQ queues | Update URL → restart API + worker → `node scripts/checkOpsHealth.js` | Queue job history may reset on new DB |
| `GEMINI_API_KEY` | AI Assistant | Update env → restart → ask a chat question | Never commit the key; store in env only |
| SMTP (`SMTP_PASSWORD`) | Billing/notification emails | Update app password → restart → trigger a notice | Optional; in-app notices still work without SMTP |
| Cloudinary keys | Media uploads | Update trio of cloud/name/key/secret → restart → upload a test file | Old public IDs remain valid |
| R2 keys + `BACKUP_ENCRYPTION_KEY` | Encrypted DB backups | Rotate R2 keys first; **BACKUP_ENCRYPTION_KEY** needs dual-key/re-encrypt window or old backups become unrestorable | See `docs/DEVOPS_BACKUP_DEPLOYMENT.md` |
| `OPS_STATUS_TOKEN` | `GET /ops/status` | Generate new random token → update env → restart → curl with `x-ops-token` | Required in production |

## Generate helpers

```bash
# 32-byte hex (JWT / OPS token / backup key material)
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## After every rotation

- [ ] `curl http://127.0.0.1:8082/health`
- [ ] `curl http://127.0.0.1:8082/ready`
- [ ] `node scripts/checkOpsHealth.js` (set `API_BASE_URL` / `OPS_STATUS_TOKEN` as needed)
- [ ] Smoke login + MFA challenge for one company owner
- [ ] Confirm Stripe webhook test (if billing secrets changed)
- [ ] Confirm one AI chat (if Gemini key changed)
- [ ] Confirm one backup job (if R2/backup secrets changed)

## Smoke script credentials

Never hardcode passwords in scripts. For Stage D smoke:

```bash
export SMOKE_TENANT_ID=...
export SMOKE_OWNER_EMAIL=...
export SMOKE_OWNER_PASSWORD=...
```
