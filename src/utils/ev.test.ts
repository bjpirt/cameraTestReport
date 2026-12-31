import { formatEv, isWithinTolerance, parseEv } from "./ev";

describe("formatEv", () => {
  it("shows the sign and two decimal places", () => {
    expect(formatEv(0.3)).toBe("+0.30");
    expect(formatEv(-1.256)).toBe("-1.26");
    expect(formatEv(0)).toBe("+0.00");
  });
});

describe("isWithinTolerance", () => {
  it("accepts an error exactly at the tolerance in either direction", () => {
    expect(isWithinTolerance(0.5, 0.5)).toBe(true);
    expect(isWithinTolerance(-0.5, 0.5)).toBe(true);
  });

  it("rejects an error beyond the tolerance", () => {
    expect(isWithinTolerance(-0.51, 0.5)).toBe(false);
  });
});

describe("parseEv", () => {
  it("parses whole, fractional and negative EVs", () => {
    expect(parseEv(" 12 ")).toBe(12);
    expect(parseEv("7.5")).toBe(7.5);
    expect(parseEv("-2")).toBe(-2);
  });

  it("returns null for empty or invalid text", () => {
    expect(parseEv(" ")).toBeNull();
    expect(parseEv("abc")).toBeNull();
  });
});
