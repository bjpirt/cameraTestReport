const STEP = 0.5;

/**
 * Tick values for an EV error axis that is symmetrical around zero and fits
 * all of the given values. The axis never shrinks below ±0.5 EV.
 */
export function getEvAxisTicks(values: number[]): number[] {
  const largest = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const limit = Math.max(STEP, Math.ceil(largest / STEP) * STEP);
  return [-limit, -limit / 2, 0, limit / 2, limit];
}
