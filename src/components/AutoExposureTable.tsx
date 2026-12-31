import { useState } from "react";
import type { AutoExposureReading } from "../types/AutoExposure";
import { addAutoExposureEv, hasReadingData } from "../utils/autoExposure";
import { isWithinTolerance, parseEv } from "../utils/ev";

type Field = "before" | "after";

interface AutoExposureTableProps {
  readings: AutoExposureReading[];
  onChange: (readings: AutoExposureReading[]) => void;
  showBefore: boolean;
  tolerance: number;
}

const getInputId = (field: Field, index: number) => `ae-${field}-${index}`;

export function AutoExposureTable({
  readings,
  onChange,
  showBefore,
  tolerance,
}: AutoExposureTableProps) {
  const [newEv, setNewEv] = useState("");
  const fields: Field[] = showBefore ? ["before", "after"] : ["after"];

  const handleErrorChange = (id: string, field: Field, text: string) => {
    onChange(readings.map((r) => (r.id === id ? { ...r, [field]: parseEv(text) } : r)));
  };

  // Move down the column, then on to the top of the next one
  const handleReadingKeyDown = (e: React.KeyboardEvent, index: number, field: Field) => {
    if (e.key !== "Enter" && (e.key !== "Tab" || e.shiftKey)) return;
    const next =
      document.getElementById(getInputId(field, index + 1)) ??
      (field === "before" ? document.getElementById(getInputId("after", 0)) : null);
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const handleAddEv = () => {
    const ev = parseEv(newEv);
    if (ev === null) return;
    onChange(addAutoExposureEv(readings, ev, `ae-ev-${Date.now()}`));
    setNewEv("");
  };

  const handleDeleteEv = (reading: AutoExposureReading) => {
    if (
      hasReadingData(reading) &&
      !window.confirm(`Are you sure you want to remove EV ${reading.ev}? This will delete its data.`)
    ) {
      return;
    }
    onChange(readings.filter((r) => r.id !== reading.id));
  };

  return (
    <>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 font-medium text-gray-600">EV</th>
            {fields.map((field) => (
              <th key={field} className="text-left py-2 font-medium text-gray-600">
                {!showBefore ? "Error (EV)" : field === "before" ? "Before (EV)" : "After (EV)"}
              </th>
            ))}
            <th className="w-8 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading, index) => (
            <tr key={reading.id} className="group border-b border-gray-100">
              <td className="py-1.5 font-mono">{reading.ev}</td>
              {fields.map((field) => (
                <td key={field} className="py-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      id={getInputId(field, index)}
                      aria-label={`EV ${reading.ev} ${showBefore ? `${field} error` : "error"}`}
                      value={reading[field] ?? ""}
                      onChange={(e) => handleErrorChange(reading.id, field, e.target.value)}
                      onKeyDown={(e) => handleReadingKeyDown(e, index, field)}
                      className="w-20 px-2 py-0.5 border border-gray-300 rounded text-right font-mono
                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="—"
                    />
                    <ToleranceMark error={reading[field]} tolerance={tolerance} />
                  </div>
                </td>
              ))}
              <td className="py-1.5 text-right">
                {readings.length > 1 && (
                  <button
                    onClick={() => handleDeleteEv(reading)}
                    className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100"
                    aria-label={`Remove EV ${reading.ev}`}
                  >
                    ×
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form
        className="flex gap-2 mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          handleAddEv();
        }}
      >
        <input
          type="text"
          inputMode="decimal"
          value={newEv}
          onChange={(e) => setNewEv(e.target.value)}
          placeholder="e.g. 10"
          aria-label="New EV"
          className="w-24 px-2 py-1 text-sm border border-gray-300 rounded
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <button
          type="submit"
          className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
        >
          Add EV
        </button>
      </form>
    </>
  );
}

function ToleranceMark({ error, tolerance }: { error: number | null; tolerance: number }) {
  if (error === null) return null;
  return isWithinTolerance(error, tolerance) ? (
    <span className="text-green-600" title="Within tolerance">✓</span>
  ) : (
    <span className="text-red-600" title="Out of tolerance">✗</span>
  );
}
