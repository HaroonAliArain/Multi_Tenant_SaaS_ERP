describe("application shell", () => {
  it("renders the public sign-in page", () => {
    cy.visit("/login");
    cy.get("h3").should("contain.text", "Welcome back");
    cy.get("#workspace").should("be.visible");
  });
});
