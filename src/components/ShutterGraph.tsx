import { forwardRef } from "react";
import { EvGraph, type EvGraphRef, type EvGraphSeries, type EvRange } from "./EvGraph";
import { ShutterReading } from "../types/ShutterReading";
import {
  calculateEvDifference,
  fractionToMs,
  getToleranceForSpeed,
  sortSlowToFast,
} from "../utils/shutter";
import { calculateAverage, calculateStdDev } from "../utils/statistics";

interface ShutterGraphProps {
  readings: ShutterReading[];
  showBeforeColumn: boolean;
  showMultipleMeasurements: boolean;
}

const BEFORE_COLOR = "#9ca3af";
const AFTER_COLOR = "#2563eb";

function calculateAverageEv(expectedMs: number, samples: number[]): number | null {
  const avg = calculateAverage(samples);
  return avg === null ? null : calculateEvDifference(expectedMs, avg);
}

// The ±1σ range of the samples, converted to EV
function calculateEvVarianceRange(expectedMs: number, samples: number[]): EvRange | null {
  const avg = calculateAverage(samples);
  const stdDev = calculateStdDev(samples);
  if (avg === null || stdDev === null) return null;

  return [
    calculateEvDifference(expectedMs, Math.max(0.001, avg - stdDev)),
    calculateEvDifference(expectedMs, avg + stdDev),
  ];
}

export const ShutterGraph = forwardRef<EvGraphRef, ShutterGraphProps>(
  function ShutterGraph({ readings, showBeforeColumn, showMultipleMeasurements }, ref) {
    const sorted = sortSlowToFast(readings);

    const createSeries = (
      name: string,
      color: string,
      field: "beforeSamples" | "measurementSamples"
    ): EvGraphSeries => ({
      name,
      color,
      values: sorted.map((r) => calculateAverageEv(fractionToMs(r.expectedTime), r[field])),
      ranges: showMultipleMeasurements
        ? sorted.map((r) => calculateEvVarianceRange(fractionToMs(r.expectedTime), r[field]))
        : undefined,
    });

    const series = showBeforeColumn
      ? [
          createSeries("Before", BEFORE_COLOR, "beforeSamples"),
          createSeries("After", AFTER_COLOR, "measurementSamples"),
        ]
      : [createSeries("Actual", AFTER_COLOR, "measurementSamples")];

    return (
      <EvGraph
        ref={ref}
        title="Shutter Speed Graph"
        containerId="shutter-graph-container"
        points={sorted.map((r) => ({
          label: r.expectedTime,
          tolerance: getToleranceForSpeed(r.expectedTime),
        }))}
        series={series}
        formatPointLabel={(label) => `Expected: ${label}`}
      />
    );
  }
);
