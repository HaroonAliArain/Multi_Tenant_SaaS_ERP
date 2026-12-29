# Public Staging Domain + Let’s Encrypt + Stripe Webhook

This guide takes the ERP API from local Docker TLS to a **public HTTPS hostname**, then points **Stripe** at that webhook.

You need **one** of these hosts:

| Path | When to use |
|------|-------------|
| **A — VPS** (DigitalOcean, Hetzner, Lightsail, etc.) | Real staging server with a public IP |
| **B — Cloudflare Tunnel** | Keep running on this Windows PC; no open router ports |
| **C — ngrok** (temporary) | Quick Stripe webhook test only |

Replace placeholders:

- `STAGING_DOMAIN` → e.g. `api.staging.yourdomain.com`
- `CERTBOT_EMAIL` → your email for Let’s Encrypt notices
- `STAGING_APP_URL` → frontend origin, e.g. `https://app.staging.yourdomain.com`

---

## Path A — VPS + Let’s Encrypt (recommended for real staging)

### 1) DNS

Create an **A record** (or AAAA):

```
api.staging.yourdomain.com  →  <VPS public IPv4>
```

Wait until DNS resolves:

```bash
nslookup api.staging.yourdomain.com
```

### 2) Open firewall

Allow inbound **TCP 80** and **443** to the VPS.

### 3) Deploy the stack on the VPS

Copy the repo, configure `backend/.env`, then:

```bash
export PORT=8080
export STAGING_DOMAIN=api.staging.yourdomain.com
export CERTBOT_EMAIL=you@example.com

docker compose up -d redis backend worker

# First boot: HTTP only (so ACME can succeed before certs exist)
node scripts/renderStagingNginx.js --http-only
docker compose -f docker-compose.yml -f docker-compose.staging.yml --profile staging-tls up -d proxy

# Issue certificate
node scripts/issueLetsEncryptCert.js
# Optional dry-run CA: LETSENCRYPT_STAGING=true node scripts/issueLetsEncryptCert.js

# Switch nginx to HTTPS and reload
node scripts/renderStagingNginx.js
docker compose -f docker-compose.yml -f docker-compose.staging.yml --profile staging-tls up -d proxy certbot
```

### 4) Verify TLS

```bash
curl -s https://$STAGING_DOMAIN/health
curl -s https://$STAGING_DOMAIN/ready
```

---

## Path B — Cloudflare Tunnel (this Windows PC)

Use when you do **not** have a VPS, but own a domain on Cloudflare.

1. In Cloudflare Zero Trust, create a tunnel that points:
   - Public hostname `api.staging.yourdomain.com`
   - Service `https://127.0.0.1:443` (local `erp_proxy`) **or** `http://127.0.0.1:8082` (API directly)
2. Cloudflare terminates TLS for you (orange-cloud / tunnel certs). Let’s Encrypt on the box is optional.
3. Keep Docker stack running locally (`PORT=8082`).
4. Stripe webhook URL becomes:

```text
https://api.staging.yourdomain.com/api/subscriptions/webhook
```

---

## Path C — ngrok (temporary Stripe test)

```bash
ngrok http 8082
# Use the https://xxxx.ngrok-free.app URL as the Stripe webhook endpoint
```

Do **not** treat ngrok URLs as permanent staging.

---

## Stripe webhook setup (all paths)

### 1) Print the checklist

```bash
set STAGING_DOMAIN=api.staging.yourdomain.com
set STAGING_APP_URL=https://app.staging.yourdomain.com
node scripts/printStagingStripeWebhook.js
```

### 2) Stripe Dashboard (Test mode)

1. Open [Stripe Test Webhooks](https://dashboard.stripe.com/test/webhooks)
2. **Add endpoint** → URL:

```text
https://api.staging.yourdomain.com/api/subscriptions/webhook
```

3. Select events (at least):
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
4. Reveal **Signing secret** (`whsec_...`)

### 3) Update `backend/.env`

```env
CLIENT_URL=https://app.staging.yourdomain.com
STRIPE_CHECKOUT_SUCCESS_URL=https://app.staging.yourdomain.com/billing/success?session_id={CHECKOUT_SESSION_ID}
STRIPE_CHECKOUT_CANCEL_URL=https://app.staging.yourdomain.com/billing/cancel
STRIPE_WEBHOOK_SECRET=whsec_...
```

Restart API:

```bash
docker compose up -d --force-recreate backend
```

### 4) Send a Stripe test event

Dashboard → Webhook → **Send test webhook**.  
API should return **2xx**. Unsigned posts must still fail (400/401).

---

## Frontend CORS note

`CLIENT_URL` must match the browser origin of the staging frontend exactly, or CORS will block API calls.

---

## Rollback to local-only TLS

```bash
docker compose --profile tls-proxy up -d proxy
# uses deployment/certs self-signed PEMs (127.0.0.1)
```

---

## What this repo cannot do alone

- Buy/register a domain  
- Create DNS records in your registrar  
- Log into Stripe / Cloudflare for you  

Once you send **`STAGING_DOMAIN`**, **`CERTBOT_EMAIL`**, and whether you use **VPS or Cloudflare Tunnel**, the remaining cutover steps are mechanical using the scripts above.
