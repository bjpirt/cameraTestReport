import { forwardRef } from "react";
import type { LightMeter } from "../types/LightMeter";
import { calculateMeterError, type IndicationField } from "../utils/lightMeter";
import {
  AFTER_COLOR,
  BEFORE_COLOR,
  EvGraph,
  type EvGraphRef,
  type EvGraphSeries,
} from "./EvGraph";
import { LightMeterTable } from "./LightMeterTable";
import { PositiveNumberInput } from "./PositiveNumberInput";

interface LightMeterSectionProps {
  lightMeter: LightMeter;
  onChange: (lightMeter: LightMeter) => void;
}

export const LightMeterSection = forwardRef<EvGraphRef, LightMeterSectionProps>(
  function LightMeterSection({ lightMeter, onChange }, ref) {
    const { readings, showBefore, iso, tolerance } = lightMeter;

    const createSeries = (name: string, color: string, field: IndicationField): EvGraphSeries => ({
      name,
      color,
      values: readings.map((r) => calculateMeterError(r.ev, r[field], iso)),
    });

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-lg shadow p-4" aria-label="Light meter readings">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            <h2 className="text-lg font-semibold text-gray-800">Light Meter Readings</h2>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBefore}
                  onChange={(e) => onChange({ ...lightMeter, showBefore: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Before and After
              </label>
              <PositiveNumberInput
                label="ISO"
                value={iso}
                step={1}
                onChange={(value) => onChange({ ...lightMeter, iso: value })}
              />
              <PositiveNumberInput
                label="Tolerance ±"
                value={tolerance}
                step={0.1}
                onChange={(value) => onChange({ ...lightMeter, tolerance: value })}
              />
            </div>
          </div>
          <LightMeterTable
            lightMeter={lightMeter}
            onChange={(updated) => onChange({ ...lightMeter, readings: updated })}
          />
        </section>
        <EvGraph
          ref={ref}
          title="Light Meter Graph"
          containerId="light-meter-graph-container"
          points={readings.map((r) => ({ label: String(r.ev), tolerance }))}
          series={
            showBefore
              ? [
                  createSeries("Before", BEFORE_COLOR, "before"),
                  createSeries("After", AFTER_COLOR, "after"),
                ]
              : [createSeries("Error", AFTER_COLOR, "after")]
          }
          formatPointLabel={(label) => `EV ${label}`}
          showLegend={showBefore}
          connectNulls
        />
      </div>
    );
  }
);
