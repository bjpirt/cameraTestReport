import { forwardRef, useState } from "react";
import {
  createAutoExposureSet,
  type AutoExposure,
  type AutoExposureSet,
} from "../types/AutoExposure";
import {
  getAutoExposureGraphData,
  getNextSetName,
  getSetColor,
  hasReadingData,
} from "../utils/autoExposure";
import { AutoExposureTable } from "./AutoExposureTable";
import { EvGraph, type EvGraphRef } from "./EvGraph";
import { PositiveNumberInput } from "./PositiveNumberInput";

interface AutoExposureSectionProps {
  autoExposure: AutoExposure;
  onChange: (autoExposure: AutoExposure) => void;
}

export const AutoExposureSection = forwardRef<EvGraphRef, AutoExposureSectionProps>(
  function AutoExposureSection({ autoExposure, onChange }, ref) {
    const { sets, showBefore, tolerance } = autoExposure;
    const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
    const selectedSet = sets.find((s) => s.id === selectedSetId) ?? sets[0];

    const updateSelectedSet = (updates: Partial<AutoExposureSet>) => {
      onChange({
        ...autoExposure,
        sets: sets.map((s) => (s.id === selectedSet.id ? { ...s, ...updates } : s)),
      });
    };

    const handleAddSet = () => {
      const set = createAutoExposureSet(`ae-set-${Date.now()}`, getNextSetName(sets));
      onChange({ ...autoExposure, sets: [...sets, set] });
      setSelectedSetId(set.id);
    };

    const handleDeleteSet = () => {
      if (
        selectedSet.readings.some(hasReadingData) &&
        !window.confirm(`Are you sure you want to delete ${selectedSet.name}? This will delete its data.`)
      ) {
        return;
      }
      onChange({ ...autoExposure, sets: sets.filter((s) => s.id !== selectedSet.id) });
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-lg shadow p-4" aria-label="Auto exposure readings">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            <h2 className="text-lg font-semibold text-gray-800">Auto Exposure Readings</h2>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBefore}
                  onChange={(e) => onChange({ ...autoExposure, showBefore: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Before and After
              </label>
              <PositiveNumberInput
                label="Tolerance ±"
                value={tolerance}
                step={0.1}
                onChange={(value) => onChange({ ...autoExposure, tolerance: value })}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            {sets.map((set, index) => (
              <button
                key={set.id}
                onClick={() => setSelectedSetId(set.id)}
                aria-pressed={set.id === selectedSet?.id}
                className={`flex items-center gap-2 px-3 py-1 text-sm rounded-full border ${
                  set.id === selectedSet?.id
                    ? "border-gray-500 bg-gray-100 text-gray-900"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: getSetColor(index) }}
                />
                {set.name || "Untitled set"}
              </button>
            ))}
            <button
              onClick={handleAddSet}
              className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800"
            >
              + Add set
            </button>
          </div>

          {selectedSet && (
            <>
              <div className="flex items-center gap-3 mb-2">
                <label className="flex flex-1 items-center gap-2 text-sm text-gray-600">
                  Set name
                  <input
                    type="text"
                    value={selectedSet.name}
                    onChange={(e) => updateSelectedSet({ name: e.target.value })}
                    placeholder="e.g. Aperture priority, f/5.6"
                    className="flex-1 min-w-0 px-2 py-0.5 border border-gray-300 rounded
                      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </label>
                {sets.length > 1 && (
                  <button
                    onClick={handleDeleteSet}
                    className="text-sm text-gray-500 hover:text-red-600"
                  >
                    Delete set
                  </button>
                )}
              </div>
              <AutoExposureTable
                key={selectedSet.id}
                readings={selectedSet.readings}
                onChange={(readings) => updateSelectedSet({ readings })}
                showBefore={showBefore}
                tolerance={tolerance}
              />
            </>
          )}
        </section>
        <EvGraph
          ref={ref}
          title="Auto Exposure Graph"
          containerId="auto-exposure-graph-container"
          {...getAutoExposureGraphData(autoExposure)}
          formatPointLabel={(label) => `EV ${label}`}
          showLegend
          connectNulls
        />
      </div>
    );
  }
);
