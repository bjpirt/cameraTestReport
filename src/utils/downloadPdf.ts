import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import type { TDocumentDefinitions, Content, TableCell } from "pdfmake/interfaces";
import { CameraMetadata } from "../types/CameraMetadata";
import { ShutterReading } from "../types/ShutterReading";
import type { TestType } from "../types/TestType";
import type { AutoExposure, AutoExposureSet } from "../types/AutoExposure";
import type { LightMeter } from "../types/LightMeter";
import { getSetColor } from "./autoExposure";
import { formatEv, isWithinTolerance } from "./ev";
import { fractionToMs, calculateEvDifference, getToleranceForSpeed } from "./shutter";
import { calculateIndicatedEv, calculateMeterError, type IndicationField } from "./lightMeter";
import { calculateAverage } from "./statistics";

// Initialize pdfmake with fonts
pdfMake.vfs = pdfFonts.vfs;

const TABLE_LAYOUT = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => "#e5e7eb",
  vLineColor: () => "#e5e7eb",
  paddingLeft: () => 4,
  paddingRight: () => 4,
  paddingTop: () => 2,
  paddingBottom: () => 2,
};

function getEvColor(ev: number, tolerance: number): string {
  return isWithinTolerance(ev, tolerance) ? "#16a34a" : "#dc2626";
}

interface PdfReportOptions {
  metadata: CameraMetadata;
  readings: ShutterReading[];
  actions: string[];
  notes: string;
  showBeforeColumn: boolean;
  showMultipleMeasurements: boolean;
  enabledTests: TestType[];
  autoExposure: AutoExposure;
  lightMeter: LightMeter;
  graphImageDataUrl?: string | null;
  autoExposureGraphImageDataUrl?: string | null;
  lightMeterGraphImageDataUrl?: string | null;
}

export async function downloadReportAsPdf(
  options: PdfReportOptions
): Promise<void> {
  const docDefinition = createDocumentDefinition(options);

  const filename = generateFilename(options.metadata);
  pdfMake.createPdf(docDefinition).download(filename);
}

function createDocumentDefinition({
  metadata,
  readings,
  actions,
  notes,
  showBeforeColumn,
  showMultipleMeasurements,
  enabledTests,
  autoExposure,
  lightMeter,
  graphImageDataUrl,
  autoExposureGraphImageDataUrl,
  lightMeterGraphImageDataUrl,
}: PdfReportOptions): TDocumentDefinitions {
  const content: Content[] = [
    // Title
    {
      text: "Camera Test Report",
      style: "title",
      alignment: "center",
      margin: [0, 0, 0, 20],
    },

    // Camera Information Section
    createMetadataSection(metadata),
  ];

  if (enabledTests.includes("shutter")) {
    // Graph Section (if image provided) - before readings table
    if (graphImageDataUrl) {
      content.push(createGraphSection("Shutter Speed Graph", graphImageDataUrl));
    }

    // Shutter Speed Readings Section
    content.push(createReadingsSection(readings, showBeforeColumn, showMultipleMeasurements));
  }

  if (enabledTests.includes("autoExposure")) {
    if (autoExposureGraphImageDataUrl) {
      content.push(createGraphSection("Auto Exposure Graph", autoExposureGraphImageDataUrl));
      content.push(createAutoExposureLegend(autoExposure));
    }
    content.push(createAutoExposureSection(autoExposure));
  }

  if (enabledTests.includes("lightMeter")) {
    if (lightMeterGraphImageDataUrl) {
      content.push(createGraphSection("Light Meter Graph", lightMeterGraphImageDataUrl));
    }
    content.push(createLightMeterSection(lightMeter));
  }

  // Actions Section
  if (actions.length > 0) {
    content.push(createActionsSection(actions));
  }

  // Notes Section
  if (notes.trim()) {
    content.push(createNotesSection(notes));
  }

  // Footer with generation date
  content.push({
    text: `Generated: ${new Date().toLocaleString()}`,
    style: "footer",
    alignment: "right",
    margin: [0, 30, 0, 0],
  });

  return {
    content,
    styles: {
      title: {
        fontSize: 18,
        bold: true,
      },
      sectionHeader: {
        fontSize: 12,
        bold: true,
        margin: [0, 10, 0, 4],
      },
      tableHeader: {
        bold: true,
        fontSize: 9,
        fillColor: "#f3f4f6",
      },
      tableCell: {
        fontSize: 9,
      },
      label: {
        fontSize: 10,
        color: "#6b7280",
      },
      value: {
        fontSize: 11,
      },
      footer: {
        fontSize: 9,
        color: "#9ca3af",
      },
    },
    defaultStyle: {
      font: "Roboto",
    },
    pageSize: "A4",
    pageMargins: [40, 40, 40, 40],
  };
}

function createMetadataSection(metadata: CameraMetadata): Content {
  const rows: Content[][] = [];

  if (metadata.make || metadata.model) {
    rows.push([
      { text: "Camera:", style: "label" },
      {
        text: [metadata.make, metadata.model].filter(Boolean).join(" ") || "—",
        style: "value",
      },
    ]);
  }

  if (metadata.serialNumber) {
    rows.push([
      { text: "Serial Number:", style: "label" },
      { text: metadata.serialNumber, style: "value" },
    ]);
  }

  if (metadata.customerName) {
    rows.push([
      { text: "Customer:", style: "label" },
      { text: metadata.customerName, style: "value" },
    ]);
  }

  if (metadata.serviceDate) {
    rows.push([
      { text: "Service Date:", style: "label" },
      { text: metadata.serviceDate, style: "value" },
    ]);
  }

  if (rows.length === 0) {
    return { text: "" };
  }

  return {
    stack: [
      { text: "Camera Information", style: "sectionHeader" },
      {
        table: {
          widths: [100, "*"],
          body: rows,
        },
        layout: "noBorders",
      },
    ],
  };
}

function createReadingsSection(
  readings: ShutterReading[],
  showBeforeColumn: boolean,
  showMultipleMeasurements: boolean
): Content {
  // Helper to format average with count
  const formatAvgWithCount = (samples: number[]): string => {
    const avg = calculateAverage(samples);
    if (avg === null) return "—";
    return showMultipleMeasurements && samples.length > 1
      ? `${avg.toFixed(1)} (${samples.length})`
      : avg.toFixed(1);
  };

  // Build header row
  let headerRow: TableCell[];
  let widths: string[];

  if (showMultipleMeasurements) {
    if (showBeforeColumn) {
      // Group before columns, then after columns
      headerRow = [
        { text: "Expected", style: "tableHeader", alignment: "center" },
        { text: "Before (ms)", style: "tableHeader", alignment: "center" },
        { text: "After (ms)", style: "tableHeader", alignment: "center" },
        { text: "EV Diff", style: "tableHeader", alignment: "center" },
      ];
      widths = ["*", "*", "*", "*"];
    } else {
      headerRow = [
        { text: "Expected", style: "tableHeader", alignment: "center" },
        { text: "Actual (ms)", style: "tableHeader", alignment: "center" },
        { text: "EV Diff", style: "tableHeader", alignment: "center" },
      ];
      widths = ["*", "*", "*"];
    }
  } else {
    if (showBeforeColumn) {
      headerRow = [
        { text: "Expected", style: "tableHeader", alignment: "center" },
        { text: "Before (ms)", style: "tableHeader", alignment: "center" },
        { text: "After (ms)", style: "tableHeader", alignment: "center" },
        { text: "EV Diff", style: "tableHeader", alignment: "center" },
      ];
      widths = ["*", "*", "*", "*"];
    } else {
      headerRow = [
        { text: "Expected", style: "tableHeader", alignment: "center" },
        { text: "Actual (ms)", style: "tableHeader", alignment: "center" },
        { text: "EV Diff", style: "tableHeader", alignment: "center" },
      ];
      widths = ["*", "*", "*"];
    }
  }

  const dataRows: TableCell[][] = readings.map((reading) => {
    const expectedMs = fractionToMs(reading.expectedTime);
    const measurementAvg = calculateAverage(reading.measurementSamples);
    const beforeAvg = calculateAverage(reading.beforeSamples);
    let evDiff = "—";
    let evColor = "#000000";

    if (measurementAvg !== null) {
      const ev = calculateEvDifference(expectedMs, measurementAvg);
      evDiff = formatEv(ev);
      evColor = getEvColor(ev, getToleranceForSpeed(reading.expectedTime));
    }

    if (showMultipleMeasurements) {
      if (showBeforeColumn) {
        // Group before columns, then after columns
        return [
          { text: reading.expectedTime, style: "tableCell", alignment: "center" },
          { text: formatAvgWithCount(reading.beforeSamples), style: "tableCell", alignment: "center" },
          { text: formatAvgWithCount(reading.measurementSamples), style: "tableCell", alignment: "center" },
          { text: evDiff, style: "tableCell", alignment: "center", color: evColor },
        ];
      } else {
        return [
          { text: reading.expectedTime, style: "tableCell", alignment: "center" },
          { text: formatAvgWithCount(reading.measurementSamples), style: "tableCell", alignment: "center" },
          { text: evDiff, style: "tableCell", alignment: "center", color: evColor },
        ];
      }
    } else {
      if (showBeforeColumn) {
        return [
          { text: reading.expectedTime, style: "tableCell", alignment: "center" },
          { text: beforeAvg?.toFixed(1) ?? "—", style: "tableCell", alignment: "center" },
          { text: measurementAvg?.toFixed(1) ?? "—", style: "tableCell", alignment: "center" },
          { text: evDiff, style: "tableCell", alignment: "center", color: evColor },
        ];
      } else {
        return [
          { text: reading.expectedTime, style: "tableCell", alignment: "center" },
          { text: measurementAvg?.toFixed(1) ?? "—", style: "tableCell", alignment: "center" },
          { text: evDiff, style: "tableCell", alignment: "center", color: evColor },
        ];
      }
    }
  });

  return {
    stack: [
      { text: "Shutter Speed Readings", style: "sectionHeader" },
      {
        table: {
          headerRows: 1,
          widths,
          body: [headerRow, ...dataRows],
        },
        layout: TABLE_LAYOUT,
      },
    ],
  };
}

function createGraphSection(title: string, graphImageDataUrl: string): Content {
  return {
    unbreakable: true,
    stack: [
      { text: title, style: "sectionHeader" },
      {
        image: graphImageDataUrl,
        width: 500,
        alignment: "center",
        margin: [0, 0, 0, 10],
      },
    ],
  };
}

// The legend on the page isn't part of the captured graph image
function createAutoExposureLegend({ sets, showBefore }: AutoExposure): Content {
  return {
    text: [
      ...sets.map((set, index) => ({
        text: `—  ${set.name || "Untitled set"}      `,
        color: getSetColor(index),
      })),
      ...(showBefore ? [{ text: "Dashed: before    Solid: after", color: "#6b7280" }] : []),
    ],
    fontSize: 9,
    alignment: "center",
  };
}

function createAutoExposureSection({ sets, showBefore, tolerance }: AutoExposure): Content {
  const heading: Content[] = [
    { text: "Auto Exposure Readings", style: "sectionHeader" },
    { text: `Tolerance: ±${tolerance} EV`, style: "label", margin: [0, 0, 0, 8] },
  ];

  // Keep the heading on the same page as the first table
  return {
    stack: sets.map((set, index) =>
      createAutoExposureSetTable(set, showBefore, tolerance, index === 0 ? heading : [])
    ),
  };
}

function createErrorCell(error: number | null, tolerance: number): TableCell {
  return {
    text: error === null ? "—" : formatEv(error),
    style: "tableCell",
    alignment: "center",
    color: error === null ? "#000000" : getEvColor(error, tolerance),
  };
}

function createAutoExposureSetTable(
  set: AutoExposureSet,
  showBefore: boolean,
  tolerance: number,
  heading: Content[]
): Content {
  const headers = showBefore ? ["EV", "Before (EV)", "After (EV)"] : ["EV", "Error (EV)"];

  return {
    unbreakable: true,
    margin: [0, 0, 0, 8],
    stack: [
      ...heading,
      { text: set.name || "Untitled set", fontSize: 10, bold: true, margin: [0, 0, 0, 3] },
      {
        table: {
          headerRows: 1,
          widths: headers.map(() => "*"),
          body: [
            headers.map((text) => ({ text, style: "tableHeader", alignment: "center" as const })),
            ...set.readings.map((reading) => [
              { text: String(reading.ev), style: "tableCell", alignment: "center" as const },
              ...(showBefore ? [createErrorCell(reading.before, tolerance)] : []),
              createErrorCell(reading.after, tolerance),
            ]),
          ],
        },
        layout: TABLE_LAYOUT,
      },
    ],
  };
}

function createLightMeterSection({
  readings,
  showBefore,
  iso,
  tolerance,
}: LightMeter): Content {
  const headers = showBefore
    ? ["EV", "Before", "Error (EV)", "After", "Error (EV)"]
    : ["EV", "Meter setting", "Reads as", "Error (EV)"];
  const createCell = (text: string): TableCell => ({
    text,
    style: "tableCell",
    alignment: "center",
  });

  const rows = readings.map((reading): TableCell[] => {
    const createSettingCell = (field: IndicationField) => {
      const { aperture, speed } = reading[field];
      const isComplete = calculateIndicatedEv(reading[field], iso) !== null;
      return createCell(isComplete ? `f/${aperture.replace(/^f\/?/i, "")} at ${speed}` : "—");
    };
    const createMeterErrorCell = (field: IndicationField) =>
      createErrorCell(calculateMeterError(reading.ev, reading[field], iso), tolerance);

    if (showBefore) {
      return [
        createCell(String(reading.ev)),
        createSettingCell("before"),
        createMeterErrorCell("before"),
        createSettingCell("after"),
        createMeterErrorCell("after"),
      ];
    }
    const indicatedEv = calculateIndicatedEv(reading.after, iso);
    return [
      createCell(String(reading.ev)),
      createSettingCell("after"),
      createCell(indicatedEv === null ? "—" : `EV ${indicatedEv.toFixed(1)}`),
      createMeterErrorCell("after"),
    ];
  });

  return {
    unbreakable: true,
    stack: [
      { text: "Light Meter Readings", style: "sectionHeader" },
      {
        text: `ISO ${iso}, tolerance: ±${tolerance} EV${showBefore ? ". Graph: grey before, blue after" : ""}`,
        style: "label",
        margin: [0, 0, 0, 3],
      },
      {
        table: {
          headerRows: 1,
          widths: headers.map(() => "*"),
          body: [
            headers.map((text) => ({ text, style: "tableHeader", alignment: "center" as const })),
            ...rows,
          ],
        },
        layout: TABLE_LAYOUT,
      },
    ],
  };
}

function createActionsSection(actions: string[]): Content {
  return {
    stack: [
      { text: "Actions Performed", style: "sectionHeader" },
      {
        // pdfmake modifies the array it is given, so pass a copy
        ul: [...actions],
        fontSize: 11,
        margin: [0, 0, 0, 0],
      },
    ],
  };
}

function createNotesSection(notes: string): Content {
  return {
    stack: [
      { text: "Notes", style: "sectionHeader" },
      {
        text: notes,
        fontSize: 11,
        margin: [0, 0, 0, 0],
      },
    ],
  };
}

function generateFilename(metadata: CameraMetadata): string {
  const parts: string[] = [];

  if (metadata.make) {
    parts.push(sanitizeForFilename(metadata.make));
  }
  if (metadata.model) {
    parts.push(sanitizeForFilename(metadata.model));
  }
  if (metadata.serialNumber) {
    parts.push(sanitizeForFilename(metadata.serialNumber));
  }

  if (parts.length === 0) {
    parts.push("camera-report");
  }

  if (metadata.serviceDate) {
    parts.push(metadata.serviceDate);
  }

  return `${parts.join("-")}.pdf`;
}

function sanitizeForFilename(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
