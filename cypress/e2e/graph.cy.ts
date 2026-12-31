describe("Shutter Speed Graph", () => {
  beforeEach(() => {
    cy.visit("/");
  });

  it("displays graph section", () => {
    cy.contains("Shutter Speed Graph");
  });

  it("renders chart with Y-axis showing EV values", () => {
    // Check for Y-axis labels
    cy.get(".recharts-yAxis").should("exist");
  });

  it("renders chart with X-axis showing shutter speeds", () => {
    // Check for X-axis with shutter speed labels
    cy.get(".recharts-xAxis").should("exist");
    cy.contains("1/1000");
  });

  it("runs from the slowest speed on the left to the fastest on the right", () => {
    cy.get(".recharts-xAxis-tick-labels text").first().should("have.text", "1");
    cy.get(".recharts-xAxis-tick-labels text").last().should("have.text", "1/1000");
  });

  it("widens the Y-axis to fit a large error", () => {
    cy.get(".recharts-yAxis-tick-labels text").last().should("have.text", "+0.5");

    // 4000ms at 1s is +2 EV
    cy.get("#reading-actual-0").type("4000");

    cy.get(".recharts-yAxis-tick-labels text").last().should("have.text", "+2");
  });
});
