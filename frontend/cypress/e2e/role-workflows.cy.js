const apiResponse = (data = []) => ({
  success: true,
  message: "Request completed",
  data,
});

const stubApi = () => {
  cy.intercept(
    { method: "GET", hostname: "localhost", port: 8080, pathname: "/api/**" },
    { body: apiResponse([]) }
  );
  cy.intercept(
    { method: /POST|PUT|PATCH|DELETE/, hostname: "localhost", port: 8080, pathname: "/api/**" },
    { body: apiResponse({}) }
  );
};

const signIn = (role, { plan = "enterprise" } = {}) => {
  cy.intercept("POST", "**/api/auth/login", (request) => {
    request.reply({
      body: apiResponse({
        user: {
          id: `test-${role}`,
          firstName: "Test",
          lastName: role,
          email: `${role}@example.test`,
          tenantId: "tenant-cypress",
          role,
          plan,
        },
        accessToken: "cypress-access-token",
        refreshToken: "cypress-refresh-token",
      }),
    });
  }).as("login");

  cy.visit("/login");
  cy.get("h3").should("contain.text", "Welcome back");
  cy.get("#workspace").clear().type("cypress-workspace");
  cy.get("#email").type(`${role}@example.test`);
  cy.get("#password").type("test-password");
  cy.contains("button", "Sign In").click();
  cy.wait("@login");
  cy.location("pathname").should("eq", "/dashboard");
}

const visitFromSidebar = (label, heading) => {
  cy.contains("aside a", label).click();
  cy.get("h1").should("contain.text", heading);
}

describe("role-based ERP workflows", () => {
  beforeEach(() => {
    cy.viewport(1280, 900);
    stubApi();
  });

  it("lets an owner reach core HR, operations, and billing screens", () => {
    signIn("company_owner");

    visitFromSidebar("Employees", "Staff");
    cy.intercept("POST", "**/api/employees", { body: apiResponse({}) }).as("inviteEmployee");
    cy.contains("button", "Invite Staff").click();
    cy.get('input[type="email"]').last().type("new-hire@example.test");
    cy.contains("button", "Dispatch Invitation").click();
    cy.wait("@inviteEmployee");
    cy.contains("Invitation successfully sent to new-hire@example.test").should("be.visible");

    visitFromSidebar("Attendance", "Attendance");
    visitFromSidebar("Leaves", "Leaves");
    visitFromSidebar("Payroll", "Payroll");
    visitFromSidebar("Projects", "Projects");
    visitFromSidebar("Tasks", "Tasks");
    visitFromSidebar("Inventory", "Inventory");
    visitFromSidebar("Billing", "Subscription");
  });

  it("lets an HR manager review and approve a leave request", () => {
    const pendingLeave = {
      _id: "leave-cypress-1",
      leaveType: "annual",
      startDate: "2026-12-20T00:00:00.000Z",
      endDate: "2026-12-21T00:00:00.000Z",
      totalDays: 2,
      reason: "Family event",
      status: "pending",
      employeeId: "employee-cypress-1",
    };

    cy.intercept(
      { method: "GET", hostname: "localhost", port: 8080, pathname: "/api/leaves" },
      { body: apiResponse([pendingLeave]) }
    ).as("getLeaveQueue");
    cy.intercept("PATCH", "**/api/leaves/leave-cypress-1/approve", { body: apiResponse(pendingLeave) })
      .as("approveLeave");

    signIn("hr_manager");
    visitFromSidebar("Leaves", "Leaves");
    cy.wait("@getLeaveQueue");
    cy.contains("tr", "Family event").contains("button", "Approve").click();
    cy.contains("button", "Confirm Approval").click();
    cy.wait("@approveLeave").its("request.body").should("deep.equal", {});
    cy.contains("Leave request approved").should("be.visible");
  });

  it("lets an employee check in and apply for leave while hiding manager-only navigation", () => {
    cy.intercept("POST", "**/api/attendance/check-in", { body: apiResponse({}) }).as("checkIn");
    cy.intercept("POST", "**/api/leaves", { body: apiResponse({}) }).as("applyForLeave");

    signIn("employee", { plan: "free" });
    cy.get("aside").should("not.contain", "Employees");
    cy.get("aside").should("not.contain", "Inventory");
    cy.get("aside").should("not.contain", "Billing");

    visitFromSidebar("Attendance", "Attendance");
    cy.contains("button", "Check In").click();
    cy.wait("@checkIn");
    cy.contains("You are checked in").should("be.visible");

    visitFromSidebar("Leaves", "Leaves");
    cy.contains("button", "Apply for Leave").click();
    cy.get('input[type="date"]').first().type("2026-12-20");
    cy.get('input[type="date"]').last().type("2026-12-21");
    cy.get("textarea").type("Cypress leave request");
    cy.contains("button", "Submit request").click();
    cy.wait("@applyForLeave").its("request.body").should("include", {
      reason: "Cypress leave request",
    });
    cy.contains("Your leave request has been submitted").should("be.visible");
  });

  it("explains which roles are protected by enforced MFA", () => {
    signIn("company_owner");
    visitFromSidebar("Settings", "Settings");
    cy.contains("Require MFA for all staff").should("not.exist");
    cy.contains("MFA is required for company owners and platform super admins").should("be.visible");
  });

  it("requires MFA setup before an owner receives a session", () => {
    cy.intercept("POST", "**/api/auth/login", {
      body: apiResponse({
        mfaSetupRequired: true,
        challengeToken: "mfa-setup-challenge",
      }),
    }).as("ownerLogin");
    cy.intercept(
      { method: "POST", hostname: "localhost", port: 8080, pathname: "/api/auth/mfa/enroll/start" },
      {
        body: apiResponse({
          secret: "JBSWY3DPEHPK3PXP",
          otpauthUrl: "otpauth://totp/Multi-Tenant%20ERP%3Aowner%40example.test?secret=JBSWY3DPEHPK3PXP",
          expiresAt: "2026-12-01T12:00:00.000Z",
        }),
      }
    ).as("startMfaEnrollment");
    cy.intercept(
      { method: "POST", hostname: "localhost", port: 8080, pathname: "/api/auth/mfa/enroll/verify" },
      {
        body: apiResponse({
          user: {
            id: "owner-e2e",
            firstName: "Test",
            lastName: "Owner",
            role: "company_owner",
            tenantId: "tenant-cypress",
          },
          accessToken: "mfa-complete-access-token",
          refreshToken: "mfa-complete-refresh-token",
          recoveryCodes: ["recovery-code-1", "recovery-code-2"],
        }),
      }
    ).as("verifyMfaEnrollment");

    cy.visit("/login");
    cy.get("#workspace").clear().type("cypress-workspace");
    cy.get("#email").type("owner@example.test");
    cy.get("#password").type("test-password");
    cy.contains("button", "Sign In").click();
    cy.wait("@ownerLogin");
    cy.wait("@startMfaEnrollment")
      .its("request.headers.authorization")
      .should("eq", "Bearer mfa-setup-challenge");

    cy.contains("Set up multi-factor authentication").should("be.visible");
    cy.contains("JBSWY3DPEHPK3PXP").should("be.visible");
    cy.get("#mfaCode").type("123456");
    cy.contains("button", "Verify and enable MFA").click();
    cy.wait("@verifyMfaEnrollment")
      .its("request.headers.authorization")
      .should("eq", "Bearer mfa-setup-challenge");

    cy.contains("Save your recovery codes").should("be.visible");
    cy.contains("recovery-code-1").should("be.visible");
    cy.contains("button", "I have saved these codes").click();
    cy.location("pathname").should("eq", "/dashboard");
  });
});
