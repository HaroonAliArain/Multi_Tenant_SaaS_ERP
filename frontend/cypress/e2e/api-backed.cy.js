const apiOrigin = () => new URL(Cypress.expose("apiE2eApiUrl")).origin;
const apiHost = () => new URL(Cypress.expose("apiE2eApiUrl")).hostname;
const apiPort = () => Number(new URL(Cypress.expose("apiE2eApiUrl")).port);

const signIn = (email) => {
  cy.visit("/login");
  cy.get("#workspace").clear().type(Cypress.expose("apiE2eTenantSlug"));
  cy.get("#email").type(email);
  cy.get("#password").type(Cypress.expose("apiE2ePassword"));
  cy.contains("button", "Sign In").click();
};

const visitAndVerifyApi = (label, heading, pathname) => {
  cy.intercept({
    method: "GET",
    hostname: apiHost(),
    port: apiPort(),
    pathname,
  }).as(`api${label}`);
  cy.contains("aside a", label).click();
  cy.get("h1").should("contain.text", heading);
  cy.wait(`@api${label}`)
    .its("response.statusCode")
    .should("eq", 200);
};

const completeMfaEnrollment = (verifyAlias = "@verifyMfa") => {
  cy.get('[data-testid="mfa-setup-secret"]').invoke("text").then((rawSecret) => {
    const secret = String(rawSecret || "").replace(/\s+/g, "");
    const submitCode = (attempt = 0) => {
      cy.task("totp", { secret }).then((code) => {
        cy.get("#mfaCode").clear().type(code);
        cy.contains("button", "Verify and enable MFA").click();
        cy.wait(verifyAlias).then(({ response }) => {
          if (response.statusCode === 200) return;
          if (attempt < 2 && response.statusCode === 401) {
            cy.wait(1500);
            submitCode(attempt + 1);
            return;
          }
          expect(response.statusCode).to.eq(200);
        });
      });
    };
    submitCode();
  });
};

const apiE2eDescribe = Cypress.expose("apiE2eApiUrl") ? describe : describe.skip;

apiE2eDescribe("isolated API-backed ERP browser workflows", () => {
  beforeEach(() => {
    cy.viewport(1280, 900);
  });

  it("enforces owner MFA, loads modules, and completes payroll/inventory/billing/project journeys", () => {
    const apiBase = apiOrigin();
    cy.intercept("POST", `${apiBase}/api/auth/login`).as("ownerLogin");
    cy.intercept("POST", `${apiBase}/api/auth/mfa/enroll/start`).as("beginMfa");
    cy.intercept("POST", `${apiBase}/api/auth/mfa/enroll/verify`).as("verifyMfa");
    cy.intercept("POST", `${apiBase}/api/payroll/run`).as("payrollRun");
    cy.intercept("PATCH", `${apiBase}/api/payroll/*/status`).as("payrollStatus");
    cy.intercept("POST", `${apiBase}/api/inventory/categories`).as("createCategory");
    cy.intercept("GET", `${apiBase}/api/reports/employees`).as("employeesReport");
    cy.intercept("POST", `${apiBase}/api/tasks`).as("createTask");

    signIn(Cypress.expose("apiE2eOwnerEmail"));
    cy.wait("@ownerLogin").its("response.statusCode").should("eq", 200);
    cy.wait("@beginMfa").its("response.statusCode").should("eq", 200);
    cy.window().its("localStorage.erp_access_token").should("not.exist");

    completeMfaEnrollment("@verifyMfa");
    cy.contains("Save your recovery codes").should("be.visible");
    cy.get('[role="alert"]').should("contain.text", "shown only once");
    cy.contains("button", "I have saved these codes").click();
    cy.location("pathname").should("eq", "/dashboard");

    cy.window().then((window) => {
      const token = window.localStorage.getItem("erp_access_token");
      expect(token).to.be.a("string").and.not.be.empty;
      return cy.request({
        url: `${apiBase}/api/auth/me`,
        headers: { authorization: `Bearer ${token}` },
      }).its("status").should("eq", 200);
    });

    visitAndVerifyApi("Employees", "Staff", "/api/employees");
    visitAndVerifyApi("Attendance", "Attendance", "/api/attendance/report");
    visitAndVerifyApi("Leaves", "Leaves", /^\/api\/leaves(?:\/.*)?$/);
    visitAndVerifyApi("Payroll", "Payroll", "/api/payroll");
    visitAndVerifyApi("Projects", "Projects", "/api/projects");
    visitAndVerifyApi("Tasks", "Tasks", "/api/tasks");
    visitAndVerifyApi("Inventory", "Inventory", /^\/api\/inventory(?:\/.*)?$/);
    visitAndVerifyApi("Billing", "Subscription", /^\/api\/subscriptions(?:\/.*)?$/);

    cy.contains("aside a", "Payroll").click();
    cy.get("h1").should("contain.text", "Payroll");
    cy.contains("button", "Run Payroll").click();
    cy.contains("button", "Generate records").click();
    cy.wait("@payrollRun").its("response.statusCode").should("be.oneOf", [200, 202]);
    cy.contains(/Created payroll|No new payroll|queued/i).should("be.visible");
    cy.contains("button", "Process").first().click();
    cy.wait("@payrollStatus").its("response.statusCode").should("eq", 200);
    cy.contains("button", "Mark paid").first().click();
    cy.wait("@payrollStatus").its("response.statusCode").should("eq", 200);

    cy.contains("aside a", "Inventory").click();
    cy.get("h1").should("contain.text", "Inventory");
    cy.contains("button", "Categories").click();
    cy.contains("button", /Add Categor/i).click();
    cy.get("form input").filter(":visible").first().clear().type(`Cypress Category ${Date.now()}`);
    cy.contains("button", "Create").click();
    cy.wait("@createCategory").its("response.statusCode").should("be.oneOf", [200, 201]);

    cy.contains("aside a", "Reports").click();
    cy.get("h1").should("contain.text", "Reports");
    cy.wait("@employeesReport").its("response.statusCode").should("eq", 200);

    cy.window().then((window) => {
      const token = window.localStorage.getItem("erp_access_token");
      expect(token).to.be.a("string").and.not.be.empty;

      return cy.request({
        url: `${apiBase}/api/auth/me`,
        headers: { authorization: `Bearer ${token}` },
      }).then((meResponse) => {
        const me = meResponse.body?.data || meResponse.body;
        const userId = me?._id || me?.id || me?.userId;
        const employeeId = me?.employeeId?._id || me?.employeeId;
        expect(userId).to.exist;
        expect(employeeId).to.exist;

        return cy.request({
          method: "POST",
          url: `${apiBase}/api/crm/customers`,
          headers: { authorization: `Bearer ${token}` },
          body: {
            name: `Cypress Client ${Date.now()}`,
            email: `client-${Date.now()}@example.test`,
            phone: "03001234567",
            company: "Cypress Co",
            type: "customer",
          },
        }).then((customerResponse) => {
          expect(customerResponse.status).to.be.oneOf([200, 201]);
          const customerId = customerResponse.body?.data?._id || customerResponse.body?.data?.id;
          expect(customerId).to.be.a("string");

          return cy.request({
            method: "POST",
            url: `${apiBase}/api/projects`,
            headers: { authorization: `Bearer ${token}` },
            body: {
              name: `Cypress Project ${Date.now()}`,
              description: "API-backed Cypress project",
              managerId: String(userId),
              clientId: String(customerId),
              startDate: "2035-01-01",
              endDate: "2035-03-01",
              deadline: "2035-03-01",
              budget: 6975000,
              priority: "medium",
            },
          }).then((projectResponse) => {
            expect(projectResponse.status).to.eq(201);
            const projectId = projectResponse.body?.data?._id || projectResponse.body?.data?.id;
            expect(projectId).to.be.a("string");

            return cy.request({
              method: "POST",
              url: `${apiBase}/api/tasks`,
              headers: { authorization: `Bearer ${token}` },
              body: {
                title: `Cypress Task ${Date.now()}`,
                description: "Created by API-backed Cypress journey",
                projectId: String(projectId),
                assigneeId: String(employeeId),
                reporterId: String(employeeId),
                priority: "medium",
                status: "todo",
              },
            }).then((taskResponse) => {
              expect(taskResponse.status).to.be.oneOf([200, 201]);

              return cy.request({
                method: "GET",
                url: `${apiBase}/api/subscriptions/plans`,
                headers: { authorization: `Bearer ${token}` },
              }).then((plansResponse) => {
                expect(plansResponse.status).to.eq(200);
                const plans = plansResponse.body?.data || plansResponse.body || [];
                const planList = Array.isArray(plans) ? plans : plans.plans || [];
                const targetPlan = planList.find((plan) => plan._id || plan.id);
                expect(targetPlan).to.exist;

                return cy.request({
                  method: "POST",
                  url: `${apiBase}/api/subscriptions/sandbox-upgrade`,
                  headers: { authorization: `Bearer ${token}` },
                  body: {
                    planId: String(targetPlan._id || targetPlan.id),
                    billingCycle: targetPlan.billingCycle || "monthly",
                  },
                }).its("status").should("eq", 200);
              });
            });
          });
        });
      });
    });

    cy.contains("aside a", "Tasks").click();
    cy.get("h1").should("contain.text", "Tasks");
    cy.contains(/Cypress Task/i).should("exist");
  });

  it("allows an employee to check in and submit leave, then lets HR approve it", () => {
    const apiBase = apiOrigin();
    signIn(Cypress.expose("apiE2eEmployeeEmail"));
    cy.location("pathname").should("eq", "/dashboard");

    cy.intercept("POST", `${apiBase}/api/attendance/check-in`).as("checkIn");
    cy.contains("aside a", "Attendance").click();
    cy.contains("button", "Check In").click();
    cy.wait("@checkIn").its("response.statusCode").should("eq", 201);
    cy.contains("You are checked in").should("be.visible");

    cy.intercept("POST", `${apiBase}/api/leaves`).as("submitLeave");
    cy.contains("aside a", "Leaves").click();
    cy.contains("button", "Apply for Leave").click();
    cy.get('input[type="date"]').first().type("2035-02-01");
    cy.get('input[type="date"]').last().type("2035-02-02");
    cy.get("textarea").first().type("Isolated API-backed leave request");
    cy.contains("button", "Submit request").click();

    cy.wait("@submitLeave").then(({ response }) => {
      expect(response.statusCode).to.eq(201);
      const leaveId = response.body.data._id;
      expect(leaveId).to.be.a("string").and.not.be.empty;

      cy.clearLocalStorage();
      cy.visit("/login");
      cy.get("#workspace").clear().type(Cypress.expose("apiE2eTenantSlug"));
      cy.get("#email").type(Cypress.expose("apiE2eManagerEmail"));
      cy.get("#password").type(Cypress.expose("apiE2ePassword"));
      cy.contains("button", "Sign In").click();
      cy.location("pathname").should("eq", "/dashboard");

      cy.intercept({
        method: "GET",
        hostname: apiHost(),
        port: apiPort(),
        pathname: "/api/leaves",
      }).as("managerLeaveQueue");
      cy.intercept("PATCH", `${apiBase}/api/leaves/${leaveId}/approve`).as("approveLeave");
      cy.contains("aside a", "Leaves").click();
      cy.wait("@managerLeaveQueue").its("response.statusCode").should("eq", 200);
      cy.contains("tr", "Isolated API-backed leave request")
        .contains("button", "Approve")
        .click();
      cy.contains("button", "Confirm Approval").click();
      cy.wait("@approveLeave").its("response.statusCode").should("eq", 200);
      cy.contains("Leave request approved").should("be.visible");
    });
  });

  it("enforces MFA for the platform super-admin login using the real API", () => {
    const apiBase = apiOrigin();
    cy.intercept("POST", `${apiBase}/api/admin/login`).as("adminLogin");
    cy.intercept("POST", `${apiBase}/api/admin/mfa/enroll/start`).as("beginAdminMfa");
    cy.intercept("POST", `${apiBase}/api/admin/mfa/enroll/verify`).as("verifyAdminMfa");

    cy.visit("/admin/login");
    cy.get('input[type="email"]').type(Cypress.expose("apiE2eAdminEmail"));
    cy.get('input[type="password"]').type(Cypress.expose("apiE2ePassword"));
    cy.contains("button", "Sign in").click();
    cy.wait("@adminLogin").its("response.statusCode").should("eq", 200);
    cy.wait("@beginAdminMfa").its("response.statusCode").should("eq", 200);

    completeMfaEnrollment("@verifyAdminMfa");
    cy.contains("Save your recovery codes").should("be.visible");
    cy.contains("button", "I have saved these codes").click();
    cy.location("pathname").should("eq", "/admin/dashboard");
  });
});
