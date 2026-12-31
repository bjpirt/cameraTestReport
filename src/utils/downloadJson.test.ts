import { jest } from "@jest/globals";
import { buildReportData, downloadReportAsJson, type ReportContent } from "./downloadJson";
import { safeParseReport } from "../schemas/reportSchema";
import { createDefaultAutoExposure } from "../types/AutoExposure";
import { createDefaultLightMeter } from "../types/LightMeter";
import { CameraMetadata } from "../types/CameraMetadata";
import { ShutterReading } from "../types/ShutterReading";

// Mock URL.createObjectURL and URL.revokeObjectURL
const mockCreateObjectURL = jest.fn(() => "blob:mock-url");
const mockRevokeObjectURL = jest.fn();
global.URL.createObjectURL = mockCreateObjectURL as typeof URL.createObjectURL;
global.URL.revokeObjectURL = mockRevokeObjectURL as typeof URL.revokeObjectURL;

// Track created link elements
let lastCreatedLink: { href: string; download: string; click: jest.Mock };

// Mock document methods
const mockClick = jest.fn();
const mockAppendChild = jest.fn();
const mockRemoveChild = jest.fn();
const mockCreateElement = jest.fn(() => {
  lastCreatedLink = {
    href: "",
    download: "",
    click: mockClick,
  };
  return lastCreatedLink;
});

Object.defineProperty(document, "createElement", { value: mockCreateElement });
Object.defineProperty(document.body, "appendChild", { value: mockAppendChild });
Object.defineProperty(document.body, "removeChild", { value: mockRemoveChild });

// Track blobs passed to createObjectURL
let lastCreatedBlob: Blob | null = null;
(mockCreateObjectURL as jest.Mock<(blob: Blob) => string>).mockImplementation(
  (blob: Blob) => {
    lastCreatedBlob = blob;
    return "blob:mock-url";
  }
);

describe("downloadReportAsJson", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const createMetadata = (
    overrides: Partial<CameraMetadata> = {}
  ): CameraMetadata => ({
    make: "Nikon",
    model: "F3",
    serialNumber: "12345",
    customerName: "Test User",
    serviceDate: "2024-01-15",
    createdTimestamp: "2024-01-15T10:00:00.000Z",
    ...overrides,
  });

  const createReadings = (): ShutterReading[] => [
    { id: "r1", expectedTime: "1/1000", beforeSamples: [], measurementSamples: [1.1] },
    { id: "r2", expectedTime: "1/500", beforeSamples: [], measurementSamples: [2.1] },
  ];

  const createReport = (overrides: Partial<ReportContent> = {}): ReportContent => ({
    metadata: createMetadata(),
    readings: createReadings(),
    actions: [],
    notes: "",
    showBeforeColumn: false,
    showMultipleMeasurements: false,
    enabledTests: ["shutter"],
    autoExposure: createDefaultAutoExposure(),
    lightMeter: createDefaultLightMeter(),
    ...overrides,
  });

  it("exports display settings and test data that survive re-import", () => {
    const report = createReport({
      showBeforeColumn: true,
      showMultipleMeasurements: true,
      enabledTests: ["shutter", "lightMeter"],
    });

    const result = safeParseReport(JSON.parse(JSON.stringify(buildReportData(report))));

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject(report);
  });

  it("creates a blob with JSON content", () => {
    const metadata = createMetadata();
    const readings = createReadings();
    const actions = ["Cleaned shutter"];
    const notes = "Test notes";

    downloadReportAsJson(createReport({ metadata, readings, actions, notes }));

    expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);
    expect(lastCreatedBlob).toBeInstanceOf(Blob);
    expect(lastCreatedBlob?.type).toBe("application/json");
  });

  it("creates a link element and triggers download", () => {
    const metadata = createMetadata();
    downloadReportAsJson(createReport({ metadata }));

    expect(mockCreateElement).toHaveBeenCalledWith("a");
    expect(mockAppendChild).toHaveBeenCalled();
    expect(mockClick).toHaveBeenCalled();
    expect(mockRemoveChild).toHaveBeenCalled();
  });

  it("revokes the object URL after download", () => {
    const metadata = createMetadata();
    downloadReportAsJson(createReport({ metadata }));

    expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("generates filename with make, model, serial, and date", () => {
    const metadata = createMetadata();
    downloadReportAsJson(createReport({ metadata }));

    expect(lastCreatedLink.download).toBe("nikon-f3-12345-2024-01-15.json");
  });

  it("generates filename with only available fields", () => {
    const metadata = createMetadata({
      make: "Canon",
      model: "",
      serialNumber: "",
      serviceDate: "",
    });
    downloadReportAsJson(createReport({ metadata }));

    expect(lastCreatedLink.download).toBe("canon.json");
  });

  it("uses default filename when no metadata is provided", () => {
    const metadata = createMetadata({
      make: "",
      model: "",
      serialNumber: "",
      serviceDate: "",
    });
    downloadReportAsJson(createReport({ metadata }));

    expect(lastCreatedLink.download).toBe("camera-report.json");
  });

  it("sanitizes special characters in filename", () => {
    const metadata = createMetadata({
      make: "Nikon/Canon",
      model: "F3 HP",
      serialNumber: "12@345!",
      serviceDate: "2024-01-15",
    });
    downloadReportAsJson(createReport({ metadata }));

    expect(lastCreatedLink.download).toBe("nikon-canon-f3-hp-12-345-2024-01-15.json");
  });

  it("handles metadata with leading/trailing special characters", () => {
    const metadata = createMetadata({
      make: "---Nikon---",
      model: "",
      serialNumber: "",
      serviceDate: "",
    });
    downloadReportAsJson(createReport({ metadata }));

    expect(lastCreatedLink.download).toBe("nikon.json");
  });
});
