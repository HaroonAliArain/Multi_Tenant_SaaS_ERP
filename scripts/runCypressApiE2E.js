import crypto from "node:crypto";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const suffix = crypto.randomBytes(6).toString("hex");
const platformDatabaseName = `erp_cypress_${suffix}`;
const mongoUri = `mongodb://127.0.0.1:27017/${platformDatabaseName}`;
const testPassword = "Cypress-Test-Only-Password-42!";

const freePort = () => new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        server.close((error) => (error ? reject(error) : resolve(port)));
    });
});

const waitForHttp = async (url, child, label) => {
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
        if (child.exitCode !== null) {
            throw new Error(`${label} exited before becoming ready.`);
        }
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
            if (response.ok) return;
        } catch {
            await new Promise((resolve) => setTimeout(resolve, 300));
        }
    }
    throw new Error(`${label} did not become ready at ${url}.`);
};

const run = (command, args, options) => new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
        if (code === 0) resolve();
        else reject(new Error(`${path.basename(args[0] || command)} exited with code ${code ?? signal}.`));
    });
});

const start = (command, args, options) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.once("error", (error) => console.error("E2E process error:", error.message));
    return child;
};

const stop = async (child) => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    let exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill("SIGINT");
    await Promise.race([
        exited,
        new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    if (child.exitCode === null && child.signalCode === null) {
        exited = new Promise((resolve) => child.once("exit", resolve));
        child.kill("SIGTERM");
        await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
    }
    if (child.exitCode === null && child.signalCode === null) {
        child.kill();
    }
};

const execute = async () => {
    const apiPort = await freePort();
    const webPort = await freePort();
    const password = testPassword;
    const commonEnv = {
        ...process.env,
        NODE_ENV: "test",
        MONGODB_URI: mongoUri,
        JWT_ACCESS_SECRET: crypto.randomBytes(48).toString("hex"),
        JWT_REFRESH_SECRET: crypto.randomBytes(48).toString("hex"),
        MFA_ENCRYPTION_KEY: crypto.randomBytes(32).toString("hex"),
        CYPRESS_TEST_SUFFIX: suffix,
        CYPRESS_TEST_PASSWORD: password,
        CYPRESS_API_E2E_TENANT_SLUG: `cypress-${suffix}`,
        CYPRESS_API_E2E_OWNER_EMAIL: `owner-${suffix}@example.test`,
        CYPRESS_API_E2E_MANAGER_EMAIL: `manager-${suffix}@example.test`,
        CYPRESS_API_E2E_EMPLOYEE_EMAIL: `employee-${suffix}@example.test`,
        CYPRESS_API_E2E_ADMIN_EMAIL: `admin-${suffix}@example.test`,
        CYPRESS_API_E2E_PASSWORD: password,
        PORT: String(apiPort),
        CLIENT_URL: `http://127.0.0.1:${webPort}`,
        VITE_API_URL: `http://127.0.0.1:${apiPort}`,
        CYPRESS_BASE_URL: `http://127.0.0.1:${webPort}`,
    };

    let api;
    let web;
    let seeded = false;
    let testFailed = false;
    try {
        seeded = true;
        await run(process.execPath, ["scripts/seedCypressE2E.js"], {
            cwd: path.join(root, "backend"),
            env: commonEnv,
        });

        api = start(process.execPath, ["src/server.js"], {
            cwd: path.join(root, "backend"),
            env: commonEnv,
        });
        await waitForHttp(`http://127.0.0.1:${apiPort}/health`, api, "Test API");

        web = start(process.execPath, [
            "node_modules/vite/bin/vite.js",
            "--host",
            "127.0.0.1",
            "--port",
            String(webPort),
            "--strictPort",
        ], {
            cwd: path.join(root, "frontend"),
            env: commonEnv,
        });
        await waitForHttp(`http://127.0.0.1:${webPort}`, web, "Vite");

        await run(process.execPath, [
            "node_modules/cypress/bin/cypress",
            "run",
            "--spec",
            "cypress/e2e/api-backed.cy.js",
        ], {
            cwd: path.join(root, "frontend"),
            env: commonEnv,
        });
    } catch (error) {
        testFailed = true;
        console.error(error.message);
    } finally {
        await stop(web);
        await stop(api);
        if (seeded) {
            try {
                await run(process.execPath, ["scripts/cleanupCypressE2E.js"], {
                    cwd: path.join(root, "backend"),
                    env: commonEnv,
                });
            } catch (error) {
                testFailed = true;
                console.error(error.message);
            }
        }
    }

    if (testFailed) process.exitCode = 1;
};

execute().catch((error) => {
    console.error("API-backed Cypress run failed:", error.message);
    process.exitCode = 1;
});
