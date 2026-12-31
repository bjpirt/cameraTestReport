import { TEST_OPTIONS, type TestType } from "../types/TestType";

interface TestSelectorProps {
  enabledTests: TestType[];
  onChange: (enabledTests: TestType[]) => void;
}

export function TestSelector({ enabledTests, onChange }: TestSelectorProps) {
  const handleToggle = (type: TestType, enabled: boolean) => {
    onChange(
      TEST_OPTIONS.map((option) => option.type).filter((t) =>
        t === type ? enabled : enabledTests.includes(t)
      )
    );
  };

  return (
    <fieldset className="bg-white rounded-lg shadow p-4">
      <legend className="sr-only">Tests included in this report</legend>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <span className="text-lg font-semibold text-gray-800" aria-hidden="true">
          Tests
        </span>
        {TEST_OPTIONS.map(({ type, label }) => (
          <label
            key={type}
            className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={enabledTests.includes(type)}
              onChange={(e) => handleToggle(type, e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
