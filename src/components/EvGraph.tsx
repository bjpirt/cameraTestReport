import { forwardRef, useImperativeHandle, useRef } from "react";
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { getEvAxisTicks } from "../utils/evAxis";
import { svgToDataUrl } from "../utils/svgToDataUrl";

export const BEFORE_COLOR = "#9ca3af";
export const AFTER_COLOR = "#2563eb";

export type EvRange = [number, number];

export interface EvGraphPoint {
  label: string;
  tolerance: number;
}

// values and ranges line up with the graph's points
export interface EvGraphSeries {
  name: string;
  color: string;
  dashed?: boolean;
  values: (number | null)[];
  ranges?: (EvRange | null)[];
}

interface EvGraphProps {
  title: string;
  containerId: string;
  points: EvGraphPoint[];
  series: EvGraphSeries[];
  formatPointLabel: (label: string) => string;
  showLegend?: boolean;
  // Draw lines across points that have no value
  connectNulls?: boolean;
}

export interface EvGraphRef {
  captureAsDataUrl: () => Promise<string | null>;
}

interface ChartRow {
  label: string;
  toleranceRange: EvRange;
  values: (number | null)[];
  ranges: (EvRange | null)[];
}

const formatEv = (value: number, text = String(value)) =>
  `${value > 0 ? "+" : ""}${text}`;

export const EvGraph = forwardRef<EvGraphRef, EvGraphProps>(function EvGraph(
  {
    title,
    containerId,
    points,
    series,
    formatPointLabel,
    showLegend = false,
    connectNulls = false,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    captureAsDataUrl: async () => {
      const svg = containerRef.current?.querySelector("svg");
      return svg ? svgToDataUrl(svg) : null;
    },
  }));

  const rows: ChartRow[] = points.map(({ label, tolerance }, index) => ({
    label,
    toleranceRange: [-tolerance, tolerance],
    values: series.map((s) => s.values[index]),
    ranges: series.map((s) => s.ranges?.[index] ?? null),
  }));

  const ticks = getEvAxisTicks(
    rows
      .flatMap((row) => [...row.toleranceRange, ...row.values, ...row.ranges.flat()])
      .filter((value) => value !== null)
  );

  return (
    <div className="bg-white rounded-lg shadow p-4 h-full flex flex-col">
      <h2 className="text-lg font-semibold text-gray-800 mb-3">{title}</h2>
      <div ref={containerRef} id={containerId} className="flex-1 min-h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={rows}
            margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              tickLine={{ stroke: "#9ca3af" }}
              axisLine={{ stroke: "#9ca3af" }}
            />
            <YAxis
              domain={[ticks[0], ticks[ticks.length - 1]]}
              ticks={ticks}
              tick={{ fontSize: 11 }}
              tickLine={{ stroke: "#9ca3af" }}
              axisLine={{ stroke: "#9ca3af" }}
              tickFormatter={(value: number) => formatEv(value)}
              label={{
                value: "EV",
                angle: -90,
                position: "insideLeft",
                style: { textAnchor: "middle", fontSize: 12 },
              }}
            />
            <Tooltip
              formatter={(value) =>
                typeof value === "number" ? `${formatEv(value, value.toFixed(2))} EV` : "—"
              }
              labelFormatter={(label) => formatPointLabel(String(label))}
            />
            <ReferenceLine y={0} stroke="#6b7280" strokeWidth={1} />
            <Area
              type="step"
              dataKey="toleranceRange"
              stroke="none"
              fill="#22c55e"
              fillOpacity={0.2}
              tooltipType="none"
              isAnimationActive={false}
            />
            {series.map(
              ({ color, ranges }, index) =>
                ranges && (
                  <Area
                    key={`range-${index}`}
                    type="monotone"
                    dataKey={(row: ChartRow) => row.ranges[index]}
                    stroke="none"
                    fill={color}
                    fillOpacity={0.2}
                    tooltipType="none"
                    isAnimationActive={false}
                  />
                )
            )}
            {series.map(({ name, color, dashed }, index) => (
              <Line
                key={`line-${index}`}
                name={name}
                type="monotone"
                dataKey={(row: ChartRow) => row.values[index]}
                stroke={color}
                strokeWidth={2}
                strokeDasharray={dashed ? "6 4" : undefined}
                dot={{ fill: color, strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, fill: color }}
                connectNulls={connectNulls}
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {showLegend && (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-600">
          {series.map(({ name, color, dashed }, index) => (
            <li key={index} className="flex items-center gap-1.5">
              <span
                className={`w-5 border-t-2 ${dashed ? "border-dashed" : ""}`}
                style={{ borderColor: color }}
              />
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
