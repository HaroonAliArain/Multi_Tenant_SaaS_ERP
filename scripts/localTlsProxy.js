/**
 * Lightweight local HTTPS reverse proxy for Path A when Docker/Nginx is unavailable.
 * Uses deployment/certs self-signed PEMs and forwards to the API on PORT (default 8080).
 *
 * Usage: node scripts/localTlsProxy.js
 */
import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import http from "node:http";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const key = fs.readFileSync(path.join(root, "deployment", "certs", "privkey.pem"));
const cert = fs.readFileSync(path.join(root, "deployment", "certs", "fullchain.pem"));

const HTTPS_PORT = Number(process.env.TLS_PROXY_PORT || 8443);
const TARGET_HOST = process.env.TLS_PROXY_TARGET_HOST || "127.0.0.1";
const TARGET_PORT = Number(process.env.TLS_PROXY_TARGET_PORT || process.env.PORT || 8080);

const server = https.createServer({ key, cert }, (req, res) => {
    const options = {
        hostname: TARGET_HOST,
        port: TARGET_PORT,
        path: req.url,
        method: req.method,
        headers: {
            ...req.headers,
            host: `${TARGET_HOST}:${TARGET_PORT}`,
            "x-forwarded-proto": "https",
            "x-forwarded-for": req.socket.remoteAddress || "",
        },
    };

    const proxyReq = http.request(options, (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
    });

    proxyReq.on("error", (error) => {
        res.writeHead(502, { "content-type": "application/json" });
        res.end(JSON.stringify({
            success: false,
            message: "Upstream API unavailable",
            error: error.message,
            target: `http://${TARGET_HOST}:${TARGET_PORT}`,
        }));
    });

    req.pipe(proxyReq);
});

server.listen(HTTPS_PORT, "127.0.0.1", () => {
    console.log(JSON.stringify({
        ok: true,
        https: `https://127.0.0.1:${HTTPS_PORT}`,
        upstream: `http://${TARGET_HOST}:${TARGET_PORT}`,
        note: "Self-signed cert — browser warning is expected",
    }));
});
