// Re-export the type from the Zod schema
export type { TestType } from "../schemas/reportSchema";
import type { TestType } from "../schemas/reportSchema";

// In the order the sections appear in a report
export const TEST_OPTIONS: { type: TestType; label: string }[] = [
  { type: "shutter", label: "Manual shutter speeds" },
  { type: "autoExposure", label: "Auto exposure" },
  { type: "lightMeter", label: "Light meter" },
];

export const DEFAULT_ENABLED_TESTS: TestType[] = ["shutter"];

// Starting points for the auto exposure and light meter tests
export const STANDARD_TEST_EVS = [9, 12, 15];

export const DEFAULT_EV_TOLERANCE = 0.5;
