/**
 * Renders staging nginx config from templates.
 *
 * Usage:
 *   set STAGING_DOMAIN=api.staging.example.com
 *   node scripts/renderStagingNginx.js
 *   node scripts/renderStagingNginx.js --http-only
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const domain = (process.env.STAGING_DOMAIN || "").trim().toLowerCase();
const httpOnly = process.argv.includes("--http-only");

if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
    console.error(JSON.stringify({
        ok: false,
        error: "Set STAGING_DOMAIN to a valid hostname (e.g. api.staging.example.com)",
    }));
    process.exit(1);
}

const templateName = httpOnly
    ? "staging-http-only.conf.template"
    : "staging.conf.template";
const templatePath = path.join(root, "deployment", "nginx", templateName);
const outPath = path.join(root, "deployment", "nginx", "staging.generated.conf");

const rendered = fs.readFileSync(templatePath, "utf8")
    .replaceAll("${STAGING_DOMAIN}", domain);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, rendered, "utf8");

console.log(JSON.stringify({
    ok: true,
    domain,
    mode: httpOnly ? "http-only" : "https",
    output: outPath,
}, null, 2));
