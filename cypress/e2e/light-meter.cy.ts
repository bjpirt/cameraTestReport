describe("Light meter", () => {
  const section = () => cy.get('[aria-label="Light meter readings"]');

  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("/");
    cy.contains("label", "Light meter").click();
  });

  it("enters readings at a fixed aperture and plots the errors", () => {
    cy.get("#meter-after-aperture-0").type("8{enter}");
    cy.get("#meter-after-speed-0").should("be.focused").type("1/8{enter}");
    cy.get("#meter-after-speed-1").should("be.focused").type("1/125{enter}");
    cy.get("#meter-after-speed-2").should("be.focused").type("1/500");

    section().contains("EV 13.0").should("be.visible");
    section().contains("-1.00").should("be.visible");
    section().find('[title="Within tolerance"]').should("have.length", 2);
    section().find('[title="Out of tolerance"]').should("have.length", 1);
    cy.get("#light-meter-graph-container .recharts-line-dot").should("have.length", 3);
  });

  it("keeps before and after readings and the ISO after reload", () => {
    section().contains("label", "Before and After").click();
    section().contains("label", "ISO").find("input").clear().type("400");
    cy.get("#meter-before-aperture-0").type("8");
    cy.get("#meter-before-speed-0").type("1/15");
    cy.get("#meter-after-aperture-0").type("8");
    cy.get("#meter-after-speed-0").type("1/30");

    cy.reload();

    section().contains("label", "ISO").find("input").should("have.value", "400");
    cy.get("#meter-before-speed-0").should("have.value", "1/15");
    cy.get("#meter-after-speed-0").should("have.value", "1/30");
    section().contains("+1.00").should("be.visible");
    section().contains("+0.00").should("be.visible");
  });

  it("moves from Service Date to the first aperture when it is the only test", () => {
    cy.contains("label", "Manual shutter speeds").click();
    cy.get('[data-field-id="field-date"]').click();
    cy.get("#field-date").trigger("keydown", { key: "Enter" });
    cy.get("#meter-after-aperture-0").should("be.focused");
  });

  it("exports a PDF with light meter readings", () => {
    cy.get("#meter-after-aperture-0").type("8{enter}");
    cy.get("#meter-after-speed-0").type("1/8");
    cy.get('[aria-label="Download report as PDF"]').click();
    cy.readFile(
      `${Cypress.config("downloadsFolder")}/camera-report-${new Date().toISOString().split("T")[0]}.pdf`,
      null
    );
    cy.get("#meter-after-speed-0").should("have.value", "1/8");
  });
});
