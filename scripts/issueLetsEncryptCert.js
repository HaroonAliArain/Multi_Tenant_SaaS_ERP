/**
 * Issues (or renews) a Let's Encrypt certificate via certbot in Docker.
 *
 * Prerequisites:
 * - STAGING_DOMAIN DNS A/AAAA points at this host's public IP
 * - Ports 80/443 reachable from the internet
 * - HTTP-only nginx already serving /.well-known/acme-challenge/
 *
 * Usage:
 *   set STAGING_DOMAIN=api.staging.example.com
 *   set CERTBOT_EMAIL=you@example.com
 *   node scripts/issueLetsEncryptCert.js
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const domain = (process.env.STAGING_DOMAIN || "").trim().toLowerCase();
const email = (process.env.CERTBOT_EMAIL || "").trim();
const stagingAcme = process.env.LETSENCRYPT_STAGING === "true"; // Let's Encrypt staging CA (rate-limit safe)

if (!domain) {
    console.error(JSON.stringify({ ok: false, error: "STAGING_DOMAIN is required" }));
    process.exit(1);
}
if (!email || !email.includes("@")) {
    console.error(JSON.stringify({ ok: false, error: "CERTBOT_EMAIL is required" }));
    process.exit(1);
}

const www = path.join(root, "deployment", "certbot", "www");
const conf = path.join(root, "deployment", "certbot", "conf");
fs.mkdirSync(www, { recursive: true });
fs.mkdirSync(conf, { recursive: true });

const args = [
    "run", "--rm",
    "-v", `${www}:/var/www/certbot`,
    "-v", `${conf}:/etc/letsencrypt`,
    "certbot/certbot",
    "certonly",
    "--webroot",
    "-w", "/var/www/certbot",
    "-d", domain,
    "--email", email,
    "--agree-tos",
    "--non-interactive",
    "--rsa-key-size", "2048",
];

if (stagingAcme) {
    args.push("--staging");
}

console.log(JSON.stringify({
    ok: true,
    step: "certbot_start",
    domain,
    email,
    letsEncryptStagingCA: stagingAcme,
}));

const result = spawnSync("docker", args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
});

if (result.status !== 0) {
    console.error(JSON.stringify({
        ok: false,
        error: "certbot failed — confirm DNS A record and that port 80 reaches this host",
        exitCode: result.status,
    }));
    process.exit(result.status || 1);
}

console.log(JSON.stringify({
    ok: true,
    step: "certbot_done",
    certPath: `deployment/certbot/conf/live/${domain}/fullchain.pem`,
    next: [
        "node scripts/renderStagingNginx.js",
        "docker compose -f docker-compose.yml -f docker-compose.staging.yml --profile staging-tls up -d proxy",
        "node scripts/printStagingStripeWebhook.js",
    ],
}, null, 2));
