describe("Test selection", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("/");
  });

  it("shows only manual shutter speeds by default", () => {
    cy.contains("label", "Manual shutter speeds").find("input").should("be.checked");
    cy.contains("label", "Auto exposure").find("input").should("not.be.checked");
    cy.contains("label", "Light meter").find("input").should("not.be.checked");
    cy.contains("Shutter Speed Readings").should("be.visible");
  });

  it("hides the shutter section and keeps its data", () => {
    cy.get('input[type="number"]').first().type("1.2");

    cy.contains("label", "Manual shutter speeds").click();
    cy.contains("Shutter Speed Readings").should("not.exist");

    cy.contains("label", "Manual shutter speeds").click();
    cy.get('input[type="number"]').first().should("have.value", "1.2");
  });

  it("persists the selection after page reload", () => {
    cy.contains("label", "Manual shutter speeds").click();
    cy.contains("label", "Light meter").click();

    cy.reload();

    cy.contains("label", "Manual shutter speeds").find("input").should("not.be.checked");
    cy.contains("label", "Light meter").find("input").should("be.checked");
    cy.contains("Shutter Speed Readings").should("not.exist");
  });

  it("keeps a separate selection for each report", () => {
    cy.contains("label", "Auto exposure").click();

    cy.get('[aria-label="Open reports menu"]').click();
    cy.contains("button", "New Report").click();

    cy.contains("label", "Auto exposure").find("input").should("not.be.checked");
  });
});
