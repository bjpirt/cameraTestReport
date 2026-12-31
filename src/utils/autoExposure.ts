import type { EvGraphPoint, EvGraphSeries } from "../components/EvGraph";
import type {
  AutoExposure,
  AutoExposureReading,
  AutoExposureSet,
} from "../types/AutoExposure";

// Chosen to stand apart from each other and from the green tolerance band
const SET_COLORS = ["#2563eb", "#ea580c", "#9333ea", "#0891b2", "#db2777", "#78350f"];

export function getSetColor(index: number): string {
  return SET_COLORS[index % SET_COLORS.length];
}

export function hasReadingData(reading: AutoExposureReading): boolean {
  return reading.before !== null || reading.after !== null;
}

/**
 * Add an EV in ascending order. Returns the same readings if it is already there.
 */
export function addAutoExposureEv(
  readings: AutoExposureReading[],
  ev: number,
  id: string
): AutoExposureReading[] {
  if (readings.some((r) => r.ev === ev)) return readings;
  return [...readings, { id, ev, before: null, after: null }].sort((a, b) => a.ev - b.ev);
}

export function getNextSetName(sets: AutoExposureSet[]): string {
  let number = sets.length + 1;
  while (sets.some((s) => s.name === `Set ${number}`)) number++;
  return `Set ${number}`;
}

/**
 * Combine every set onto one axis. Sets can test different EVs, so a set has
 * no value at the EVs it doesn't include.
 */
export function getAutoExposureGraphData({ sets, tolerance, showBefore }: AutoExposure): {
  points: EvGraphPoint[];
  series: EvGraphSeries[];
} {
  const evs = [...new Set(sets.flatMap((s) => s.readings.map((r) => r.ev)))].sort(
    (a, b) => a - b
  );

  const createSeries = (
    set: AutoExposureSet,
    index: number,
    field: "before" | "after"
  ): EvGraphSeries => ({
    name: showBefore ? `${set.name} (${field})` : set.name,
    color: getSetColor(index),
    dashed: field === "before",
    values: evs.map((ev) => set.readings.find((r) => r.ev === ev)?.[field] ?? null),
  });

  return {
    points: evs.map((ev) => ({ label: String(ev), tolerance })),
    series: sets.flatMap((set, index) => [
      ...(showBefore ? [createSeries(set, index, "before")] : []),
      createSeries(set, index, "after"),
    ]),
  };
}
