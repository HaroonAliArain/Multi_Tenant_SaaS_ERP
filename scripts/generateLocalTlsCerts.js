import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const certDir = path.join(root, "deployment", "certs");
const keyPath = path.join(certDir, "privkey.pem");
const certPath = path.join(certDir, "fullchain.pem");
const require = createRequire(import.meta.url);

fs.mkdirSync(certDir, { recursive: true });

const ensureSelfsigned = () => {
    try {
        return require("selfsigned");
    } catch {
        execSync("npm install selfsigned@2.4.1 --no-save --prefix ./backend", {
            cwd: root,
            stdio: "inherit",
        });
        return createRequire(path.join(root, "backend", "package.json"))("selfsigned");
    }
};

const selfsigned = ensureSelfsigned();
const attrs = [{ name: "commonName", value: "localhost" }];
const pems = selfsigned.generate(attrs, {
    keySize: 2048,
    days: 365,
    algorithm: "sha256",
    extensions: [
        {
            name: "subjectAltName",
            altNames: [
                { type: 2, value: "localhost" },
                { type: 7, ip: "127.0.0.1" },
            ],
        },
    ],
});

fs.writeFileSync(keyPath, pems.private);
fs.writeFileSync(certPath, pems.cert);

console.log(JSON.stringify({
    ok: true,
    keyPath,
    certPath,
    keyBytes: fs.statSync(keyPath).size,
    certBytes: fs.statSync(certPath).size,
}, null, 2));
