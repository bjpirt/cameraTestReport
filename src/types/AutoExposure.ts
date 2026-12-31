// Re-export the types from the Zod schema
export type {
  AutoExposure,
  AutoExposureReading,
  AutoExposureSet,
} from "../schemas/reportSchema";
import type { AutoExposure, AutoExposureSet } from "../schemas/reportSchema";
import { DEFAULT_EV_TOLERANCE, STANDARD_TEST_EVS } from "./TestType";

export function createAutoExposureSet(id: string, name: string): AutoExposureSet {
  return {
    id,
    name,
    readings: STANDARD_TEST_EVS.map((ev) => ({
      id: `${id}-ev-${ev}`,
      ev,
      before: null,
      after: null,
    })),
  };
}

export function createDefaultAutoExposure(): AutoExposure {
  return {
    tolerance: DEFAULT_EV_TOLERANCE,
    showBefore: false,
    sets: [createAutoExposureSet("ae-set-1", "Set 1")],
  };
}
