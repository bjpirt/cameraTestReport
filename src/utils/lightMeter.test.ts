import {
  addMeterEv,
  calculateIndicatedEv,
  calculateMeterError,
  parseAperture,
  parseSpeed,
  setAperture,
} from "./lightMeter";
import { createDefaultLightMeter } from "../types/LightMeter";

describe("parseAperture", () => {
  it("accepts a number with or without f/", () => {
    expect(parseAperture("5.6")).toBe(5.6);
    expect(parseAperture("f/5.6")).toBe(5.6);
    expect(parseAperture("F8")).toBe(8);
  });

  it("rejects empty, zero and invalid text", () => {
    expect(parseAperture("")).toBeNull();
    expect(parseAperture("0")).toBeNull();
    expect(parseAperture("wide")).toBeNull();
  });
});

describe("parseSpeed", () => {
  it("parses fractions and whole seconds", () => {
    expect(parseSpeed("1/125")).toBeCloseTo(0.008);
    expect(parseSpeed("2")).toBe(2);
    expect(parseSpeed("2s")).toBe(2);
  });

  it("rejects unfinished and invalid text", () => {
    expect(parseSpeed("")).toBeNull();
    expect(parseSpeed("1/")).toBeNull();
    expect(parseSpeed("1/0")).toBeNull();
    expect(parseSpeed("B")).toBeNull();
  });
});

describe("calculateIndicatedEv", () => {
  const ev = (aperture: string, speed: string, iso = 100) =>
    calculateIndicatedEv({ aperture, speed }, iso);

  it.each([
    ["1", "1", 0],
    ["8", "1/8", 9],
    ["8", "1/60", 12],
    ["8", "1/125", 13],
    ["8", "1/500", 15],
    ["11", "1/60", 13],
    ["5.6", "1/15", 9],
    ["22", "1/30", 14],
    ["1.4", "15", -3],
  ])("reads full stop markings f/%s at %s as exactly EV %d", (aperture, speed, expected) => {
    expect(ev(aperture, speed)).toBe(expected);
  });

  it.each([
    ["8", "1/50", 11 + 2 / 3],
    ["8", "1/80", 12 + 1 / 3],
    ["8", "1/90", 12.5],
    ["6.3", "1/60", 11 + 1 / 3],
    ["9.5", "1/60", 12.5],
    ["3.5", "1/60", 9 + 2 / 3],
  ])("reads part stop markings f/%s at %s as EV %d", (aperture, speed, expected) => {
    expect(ev(aperture, speed)).toBeCloseTo(expected);
  });

  it("allows for the ISO setting", () => {
    expect(ev("8", "1/250", 400)).toBe(12);
    expect(ev("8", "1/30", 50)).toBe(12);
  });

  it("returns null until both values are entered", () => {
    expect(ev("8", "")).toBeNull();
    expect(ev("", "1/60")).toBeNull();
  });
});

describe("calculateMeterError", () => {
  it("is negative when the meter's settings would underexpose", () => {
    expect(calculateMeterError(12, { aperture: "8", speed: "1/125" }, 100)).toBe(-1);
  });

  it("is positive when the meter's settings would overexpose", () => {
    expect(calculateMeterError(12, { aperture: "8", speed: "1/30" }, 100)).toBe(1);
  });
});

describe("setAperture", () => {
  const { readings } = createDefaultLightMeter();
  const apertures = (rows: typeof readings) => rows.map((r) => r.after.aperture);

  it("fills the empty rows below", () => {
    expect(apertures(setAperture(readings, 0, "after", "8"))).toEqual(["8", "8", "8"]);
  });

  it("leaves the rows above and the other column alone", () => {
    const updated = setAperture(readings, 1, "after", "8");
    expect(apertures(updated)).toEqual(["", "8", "8"]);
    expect(updated[1].before.aperture).toBe("");
  });

  it("doesn't change a reading that already has a speed", () => {
    const filled = setAperture(readings, 0, "after", "8").map((r, i) =>
      i === 1 ? { ...r, after: { ...r.after, speed: "1/60" } } : r
    );
    expect(apertures(setAperture(filled, 0, "after", "4"))).toEqual(["4", "8", "8"]);
  });
});

describe("addMeterEv", () => {
  it("inserts the EV in order with the aperture from the row above", () => {
    const readings = setAperture(createDefaultLightMeter().readings, 0, "after", "8");

    const updated = addMeterEv(readings, 10, "new");

    expect(updated.map((r) => r.ev)).toEqual([9, 10, 12, 15]);
    expect(updated[1].after).toEqual({ aperture: "8", speed: "" });
  });

  it("ignores an EV that is already there", () => {
    const { readings } = createDefaultLightMeter();
    expect(addMeterEv(readings, 12, "new")).toBe(readings);
  });
});
