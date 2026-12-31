import { addAutoExposureEv, getAutoExposureGraphData, getNextSetName } from "./autoExposure";
import { createAutoExposureSet, type AutoExposureSet } from "../types/AutoExposure";

const createSet = (name: string, values: Record<number, number | null>): AutoExposureSet => ({
  id: name,
  name,
  readings: Object.entries(values).map(([ev, after]) => ({
    id: `${name}-${ev}`,
    ev: Number(ev),
    before: null,
    after,
  })),
});

describe("addAutoExposureEv", () => {
  const { readings } = createAutoExposureSet("a", "A");

  it("inserts the EV in ascending order", () => {
    expect(addAutoExposureEv(readings, 10, "new").map((r) => r.ev)).toEqual([9, 10, 12, 15]);
  });

  it("ignores an EV that is already there", () => {
    expect(addAutoExposureEv(readings, 12, "new")).toBe(readings);
  });
});

describe("getNextSetName", () => {
  it("numbers the next set", () => {
    expect(getNextSetName([createSet("Set 1", {})])).toBe("Set 2");
  });

  it("skips a name that is in use", () => {
    expect(getNextSetName([createSet("Set 2", {})])).toBe("Set 3");
  });
});

describe("getAutoExposureGraphData", () => {
  const sets = [createSet("Av", { 9: 0.1, 12: -0.2 }), createSet("Program", { 12: 0, 15: 0.4 })];

  it("combines the EVs of all sets in ascending order", () => {
    const { points } = getAutoExposureGraphData({ sets, tolerance: 0.5, showBefore: false });
    expect(points).toEqual([
      { label: "9", tolerance: 0.5 },
      { label: "12", tolerance: 0.5 },
      { label: "15", tolerance: 0.5 },
    ]);
  });

  it("leaves gaps at EVs a set doesn't include, but keeps a zero error", () => {
    const { series } = getAutoExposureGraphData({ sets, tolerance: 0.5, showBefore: false });
    expect(series.map((s) => s.values)).toEqual([
      [0.1, -0.2, null],
      [null, 0, 0.4],
    ]);
  });

  it("adds a dashed before line in the same colour for each set", () => {
    const { series } = getAutoExposureGraphData({ sets, tolerance: 0.5, showBefore: true });
    expect(series.map((s) => [s.name, s.dashed])).toEqual([
      ["Av (before)", true],
      ["Av (after)", false],
      ["Program (before)", true],
      ["Program (after)", false],
    ]);
    expect(series[0].color).toBe(series[1].color);
    expect(series[1].color).not.toBe(series[3].color);
  });
});
