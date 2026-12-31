import { isWithinTolerance } from "../utils/ev";

interface ToleranceMarkProps {
  error: number | null;
  tolerance: number;
}

export function ToleranceMark({ error, tolerance }: ToleranceMarkProps) {
  if (error === null) return null;
  return isWithinTolerance(error, tolerance) ? (
    <span className="text-green-600" title="Within tolerance">✓</span>
  ) : (
    <span className="text-red-600" title="Out of tolerance">✗</span>
  );
}
