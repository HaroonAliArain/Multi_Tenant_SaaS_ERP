import { defineConfig } from "cypress";
import { generateTotp } from "../backend/src/core/utils/totp.js";

export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || "http://127.0.0.1:5173",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: false,
    video: false,
    defaultCommandTimeout: 10000,
    setupNodeEvents(on, config) {
      on("task", {
        totp({ secret }) {
          return generateTotp(secret, Math.floor(Date.now() / 1000 / 30));
        },
      });

      const exposedValues = {
        apiE2eTenantSlug: process.env.CYPRESS_API_E2E_TENANT_SLUG,
        apiE2eOwnerEmail: process.env.CYPRESS_API_E2E_OWNER_EMAIL,
        apiE2eManagerEmail: process.env.CYPRESS_API_E2E_MANAGER_EMAIL,
        apiE2eEmployeeEmail: process.env.CYPRESS_API_E2E_EMPLOYEE_EMAIL,
        apiE2eAdminEmail: process.env.CYPRESS_API_E2E_ADMIN_EMAIL,
        apiE2ePassword: process.env.CYPRESS_API_E2E_PASSWORD,
        apiE2eApiUrl: process.env.VITE_API_URL,
      };
      config.expose = Object.fromEntries(
        Object.entries(exposedValues).filter(([, value]) => value !== undefined)
      );
      return config;
    },
  },
});
