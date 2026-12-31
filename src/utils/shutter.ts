export function msToFraction(ms: number): string {
  if (ms >= 1000) {
    const seconds = ms / 1000;
    return seconds === Math.floor(seconds) ? String(seconds) : seconds.toFixed(1);
  }
  const denominator = Math.round(1000 / ms);
  return `1/${denominator}`;
}

export function fractionToMs(fraction: string): number {
  if (fraction.includes("/")) {
    const [numerator, denominator] = fraction.split("/").map(Number);
    return (numerator / denominator) * 1000;
  }
  return Number(fraction) * 1000;
}

export function calculateEvDifference(expectedMs: number, actualMs: number): number {
  if (expectedMs === actualMs) return 0;
  // Positive EV = slower shutter = more exposure (overexposed)
  // Negative EV = faster shutter = less exposure (underexposed)
  return Math.log2(actualMs / expectedMs);
}

// Speeds faster than 1/125 (< 8ms) get ±0.333 EV tolerance, slower speeds get ±0.25 EV
export function getToleranceForSpeed(expectedTime: string): number {
  return fractionToMs(expectedTime) >= 8 ? 0.25 : 0.333;
}

// Older saved reports list their speeds fast to slow, so graphs can't rely on stored order
export function sortSlowToFast<T extends { expectedTime: string }>(readings: T[]): T[] {
  return [...readings].sort(
    (a, b) => fractionToMs(b.expectedTime) - fractionToMs(a.expectedTime)
  );
}
