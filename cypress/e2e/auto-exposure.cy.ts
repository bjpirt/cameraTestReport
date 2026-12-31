describe("Auto exposure", () => {
  const section = () => cy.get('[aria-label="Auto exposure readings"]');

  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("/");
    cy.contains("label", "Auto exposure").click();
  });

  it("starts with one set at EV 9, 12 and 15", () => {
    section().find("tbody tr").should("have.length", 3);
    cy.contains("Auto Exposure Graph").should("exist");
  });

  it("enters errors down the column and plots them", () => {
    cy.get("#ae-after-0").type("0.2{enter}");
    cy.get("#ae-after-1").should("be.focused").type("0.1{enter}");
    cy.get("#ae-after-2").should("be.focused").type("-0.7");

    section().find('[title="Within tolerance"]').should("have.length", 2);
    section().find('[title="Out of tolerance"]').should("have.length", 1);
    cy.get("#auto-exposure-graph-container .recharts-line-dot").should("have.length", 3);
  });

  it("keeps named sets with before and after readings after reload", () => {
    cy.contains("label", "Set name").find("input").clear().type("Av f/5.6");
    section().contains("label", "Before and After").click();
    cy.get("#ae-before-0").type("0.8");
    cy.get("#ae-after-0").type("0.1");
    cy.contains("+ Add set").click();
    cy.contains("label", "Set name").find("input").clear().type("Program");
    cy.get("#ae-after-0").type("-0.3");

    cy.reload();

    cy.contains("button", "Av f/5.6").should("exist");
    cy.get("#ae-before-0").should("have.value", "0.8");
    cy.get("#ae-after-0").should("have.value", "0.1");
    cy.contains("button", "Program").click();
    cy.get("#ae-after-0").should("have.value", "-0.3");
  });

  it("moves from Service Date to the first error when shutter speeds are off", () => {
    cy.contains("label", "Manual shutter speeds").click();
    cy.get('[data-field-id="field-date"]').click();
    cy.get("#field-date").trigger("keydown", { key: "Enter" });
    cy.get("#ae-after-0").should("be.focused");
  });

  it("exports a PDF with auto exposure readings", () => {
    cy.get("#ae-after-0").type("0.2");
    cy.get('[aria-label="Download report as PDF"]').click();
    cy.readFile(
      `${Cypress.config("downloadsFolder")}/camera-report-${new Date().toISOString().split("T")[0]}.pdf`,
      null
    );
    cy.get("#ae-after-0").should("have.value", "0.2");
  });
});
