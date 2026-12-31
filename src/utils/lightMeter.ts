import type { LightMeterReading, MeterIndication } from "../types/LightMeter";
import { fractionToMs } from "./shutter";

export type IndicationField = "before" | "after";

/**
 * Convert a marked value, given in stops, to the exact stop it stands for.
 * Markings are rounded: f/11 is really f/11.31 and 1/60 is really 1/64, which
 * together would look like a 0.17 EV meter error. Full stops are matched first
 * because 1/15, 1/30 and 1/60 are rounded by more than half a sixth of a stop.
 * Sixths cover the half and third stops in between.
 */
function toExactStop(stops: number): number {
  const fullStop = Math.round(stops);
  return Math.abs(stops - fullStop) < 0.1 ? fullStop : Math.round(stops * 6) / 6;
}

function toPositiveNumber(value: number): number | null {
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Parse an aperture such as "5.6" or "f/5.6" */
export function parseAperture(text: string): number | null {
  return toPositiveNumber(Number(text.trim().replace(/^f\/?/i, "")));
}

/** Parse a speed such as "1/125", "2" or "2s" into seconds */
export function parseSpeed(text: string): number | null {
  const trimmed = text.trim().replace(/\s*(s|")$/i, "");
  if (!/^[\d.]+(\/[\d.]+)?$/.test(trimmed)) return null;
  return toPositiveNumber(fractionToMs(trimmed) / 1000);
}

/**
 * The scene EV (at ISO 100) that the meter's suggested settings correspond to.
 * Returns null until both the aperture and speed are valid.
 */
export function calculateIndicatedEv(
  { aperture, speed }: MeterIndication,
  iso: number
): number | null {
  const fNumber = parseAperture(aperture);
  const seconds = parseSpeed(speed);
  if (fNumber === null || seconds === null) return null;

  return (
    toExactStop(2 * Math.log2(fNumber)) -
    toExactStop(Math.log2(seconds)) -
    toExactStop(Math.log2(iso / 100))
  );
}

/**
 * How far the meter's settings would be from correct exposure. Positive is
 * overexposed: the meter read the scene as darker than it is.
 */
export function calculateMeterError(
  ev: number,
  indication: MeterIndication,
  iso: number
): number | null {
  const indicatedEv = calculateIndicatedEv(indication, iso);
  return indicatedEv === null ? null : ev - indicatedEv;
}

/**
 * Meters are usually tested at a fixed aperture, so a new aperture also applies
 * to the rows below that shared the old one. Rows with a speed are left alone,
 * as they already record a reading.
 */
export function setAperture(
  readings: LightMeterReading[],
  index: number,
  field: IndicationField,
  aperture: string
): LightMeterReading[] {
  const previous = readings[index][field].aperture;
  const end = readings.findIndex(
    (r, i) => i > index && (r[field].aperture !== previous || r[field].speed !== "")
  );
  return readings.map((r, i) =>
    i >= index && (i === index || end === -1 || i < end)
      ? { ...r, [field]: { ...r[field], aperture } }
      : r
  );
}

export function hasMeterData(reading: LightMeterReading): boolean {
  return reading.before.speed !== "" || reading.after.speed !== "";
}

/**
 * Add an EV in ascending order, starting at the aperture used by its neighbour.
 * Returns the same readings if the EV is already there.
 */
export function addMeterEv(
  readings: LightMeterReading[],
  ev: number,
  id: string
): LightMeterReading[] {
  if (readings.some((r) => r.ev === ev)) return readings;
  const neighbour = readings.filter((r) => r.ev < ev).pop() ?? readings[0];
  const newReading: LightMeterReading = {
    id,
    ev,
    before: { aperture: neighbour?.before.aperture ?? "", speed: "" },
    after: { aperture: neighbour?.after.aperture ?? "", speed: "" },
  };
  return [...readings, newReading].sort((a, b) => a.ev - b.ev);
}
