import { getEvAxisTicks } from "./evAxis";

describe("getEvAxisTicks", () => {
  it("uses ±0.5 EV when there are no values", () => {
    expect(getEvAxisTicks([])).toEqual([-0.5, -0.25, 0, 0.25, 0.5]);
  });

  it("stays at ±0.5 EV when all values fit", () => {
    expect(getEvAxisTicks([0.1, -0.5])).toEqual([-0.5, -0.25, 0, 0.25, 0.5]);
  });

  it("widens to the next half stop for a larger positive value", () => {
    expect(getEvAxisTicks([0.6])).toEqual([-1, -0.5, 0, 0.5, 1]);
  });

  it("widens symmetrically for a larger negative value", () => {
    expect(getEvAxisTicks([0.2, -1.8])).toEqual([-2, -1, 0, 1, 2]);
  });
});
