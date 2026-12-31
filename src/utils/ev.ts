export function formatEv(ev: number): string {
  return `${ev >= 0 ? "+" : ""}${ev.toFixed(2)}`;
}

export function isWithinTolerance(ev: number, tolerance: number): boolean {
  return Math.abs(ev) <= tolerance;
}

/**
 * Parse a typed test EV. Returns null if it isn't a number.
 */
export function parseEv(text: string): number | null {
  const trimmed = text.trim();
  const ev = Number(trimmed);
  return trimmed === "" || !Number.isFinite(ev) ? null : ev;
}
