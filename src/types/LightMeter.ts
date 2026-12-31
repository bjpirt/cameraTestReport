// Re-export the types from the Zod schema
export type {
  LightMeter,
  LightMeterReading,
  MeterIndication,
} from "../schemas/reportSchema";
import type { LightMeter } from "../schemas/reportSchema";
import { DEFAULT_EV_TOLERANCE, STANDARD_TEST_EVS } from "./TestType";

export function createDefaultLightMeter(): LightMeter {
  return {
    iso: 100,
    tolerance: DEFAULT_EV_TOLERANCE,
    showBefore: false,
    readings: STANDARD_TEST_EVS.map((ev) => ({
      id: `meter-ev-${ev}`,
      ev,
      before: { aperture: "", speed: "" },
      after: { aperture: "", speed: "" },
    })),
  };
}
