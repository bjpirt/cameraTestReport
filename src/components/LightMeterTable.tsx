import { Fragment, useState } from "react";
import type { LightMeter, LightMeterReading } from "../types/LightMeter";
import { formatEv, isWithinTolerance, parseEv } from "../utils/ev";
import {
  addMeterEv,
  calculateIndicatedEv,
  calculateMeterError,
  hasMeterData,
  parseAperture,
  parseSpeed,
  setAperture,
  type IndicationField,
} from "../utils/lightMeter";
import { ToleranceMark } from "./ToleranceMark";

interface LightMeterTableProps {
  lightMeter: LightMeter;
  onChange: (readings: LightMeterReading[]) => void;
}

const getInputId = (field: IndicationField, part: "aperture" | "speed", index: number) =>
  `meter-${field}-${part}-${index}`;

const HEADER_CLASSES = "text-left py-2 font-medium text-gray-600";

export function LightMeterTable({ lightMeter, onChange }: LightMeterTableProps) {
  const { readings, showBefore, iso, tolerance } = lightMeter;
  const [newEv, setNewEv] = useState("");
  const fields: IndicationField[] = showBefore ? ["before", "after"] : ["after"];

  const handleSpeedChange = (id: string, field: IndicationField, speed: string) => {
    onChange(readings.map((r) => (r.id === id ? { ...r, [field]: { ...r[field], speed } } : r)));
  };

  // Enter goes from an aperture to its speed, then down the speeds, because the
  // aperture usually stays the same. Tab still visits every input in order.
  const handleKeyDown = (e: React.KeyboardEvent, ...nextIds: string[]) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    nextIds
      .map((id) => document.getElementById(id))
      .find((element) => element !== null)
      ?.focus();
  };

  const handleAddEv = () => {
    const ev = parseEv(newEv);
    if (ev === null) return;
    onChange(addMeterEv(readings, ev, `meter-ev-${Date.now()}`));
    setNewEv("");
  };

  const handleDeleteEv = (reading: LightMeterReading) => {
    if (
      hasMeterData(reading) &&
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
          {showBefore && (
            <tr>
              <th></th>
              <th colSpan={3} className="text-left pt-2 font-medium text-gray-800">Before</th>
              <th colSpan={3} className="text-left pt-2 font-medium text-gray-800">After</th>
              <th></th>
            </tr>
          )}
          <tr className="border-b border-gray-200">
            <th className={HEADER_CLASSES}>EV</th>
            {fields.map((field) => (
              <Fragment key={field}>
                <th className={HEADER_CLASSES}>Aperture</th>
                <th className={HEADER_CLASSES}>Speed</th>
                {!showBefore && <th className={HEADER_CLASSES}>Reads as</th>}
                <th className={HEADER_CLASSES}>Error (EV)</th>
              </Fragment>
            ))}
            <th className="w-8 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading, index) => (
            <tr key={reading.id} className="group border-b border-gray-100">
              <td className="py-1.5 font-mono">{reading.ev}</td>
              {fields.map((field) => {
                const { aperture, speed } = reading[field];
                const indicatedEv = calculateIndicatedEv(reading[field], iso);
                const error = calculateMeterError(reading.ev, reading[field], iso);
                const label = `EV ${reading.ev}${showBefore ? ` ${field}` : ""}`;
                return (
                  <Fragment key={field}>
                    <td className="py-1.5">
                      <SettingInput
                        id={getInputId(field, "aperture", index)}
                        label={`${label} aperture`}
                        value={aperture}
                        placeholder="f/8"
                        isInvalid={aperture !== "" && parseAperture(aperture) === null}
                        onChange={(value) => onChange(setAperture(readings, index, field, value))}
                        onKeyDown={(e) => handleKeyDown(e, getInputId(field, "speed", index))}
                      />
                    </td>
                    <td className="py-1.5">
                      <SettingInput
                        id={getInputId(field, "speed", index)}
                        label={`${label} speed`}
                        value={speed}
                        placeholder="1/60"
                        isInvalid={speed !== "" && parseSpeed(speed) === null}
                        onChange={(value) => handleSpeedChange(reading.id, field, value)}
                        onKeyDown={(e) =>
                          handleKeyDown(
                            e,
                            getInputId(field, "speed", index + 1),
                            ...(field === "before" ? [getInputId("after", "aperture", 0)] : [])
                          )
                        }
                      />
                    </td>
                    {!showBefore && (
                      <td className="py-1.5 font-mono text-gray-600">
                        {indicatedEv === null ? "—" : `EV ${indicatedEv.toFixed(1)}`}
                      </td>
                    )}
                    <td className="py-1.5 font-mono">
                      {error === null ? (
                        "—"
                      ) : (
                        <span
                          className={
                            isWithinTolerance(error, tolerance) ? "text-green-600" : "text-red-600"
                          }
                        >
                          {formatEv(error)} <ToleranceMark error={error} tolerance={tolerance} />
                        </span>
                      )}
                    </td>
                  </Fragment>
                );
              })}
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

interface SettingInputProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  isInvalid: boolean;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

function SettingInput({
  id,
  label,
  value,
  placeholder,
  isInvalid,
  onChange,
  onKeyDown,
}: SettingInputProps) {
  return (
    <input
      type="text"
      id={id}
      aria-label={label}
      aria-invalid={isInvalid}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      className={`w-20 px-2 py-0.5 border rounded text-right font-mono
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
          isInvalid ? "border-red-400" : "border-gray-300"
        }`}
    />
  );
}
