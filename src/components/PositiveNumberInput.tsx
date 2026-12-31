import { useState } from "react";

interface PositiveNumberInputProps {
  label: string;
  value: number;
  step: number;
  onChange: (value: number) => void;
}

/**
 * A setting that must always hold a positive number. Anything else can be
 * typed on the way to a valid value, but isn't saved and is undone on blur.
 */
export function PositiveNumberInput({ label, value, step, onChange }: PositiveNumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const handleChange = (text: string) => {
    setDraft(text);
    const number = parseFloat(text);
    if (number > 0) onChange(number);
  };

  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      {label}
      <input
        type="number"
        min={0}
        step={step}
        value={draft ?? value}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={() => setDraft(null)}
        className="w-16 px-2 py-0.5 border border-gray-300 rounded text-right font-mono
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
    </label>
  );
}
