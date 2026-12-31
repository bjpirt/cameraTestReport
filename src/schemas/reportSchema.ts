import { z } from "zod";

// Camera Metadata Schema
export const CameraMetadataSchema = z.object({
  make: z.string(),
  model: z.string(),
  serialNumber: z.string(),
  customerName: z.string(),
  serviceDate: z.string(),
  createdTimestamp: z.string(),
  liveDataMode: z.enum(["off", "reveni"]).optional(),
});

export type CameraMetadata = z.infer<typeof CameraMetadataSchema>;

// Shutter Reading Schema (current format)
export const ShutterReadingSchema = z.object({
  id: z.string(),
  expectedTime: z.string(),
  beforeSamples: z.array(z.number()),
  measurementSamples: z.array(z.number()),
});

export type ShutterReading = z.infer<typeof ShutterReadingSchema>;

// Legacy Reading Schema (for importing old format files with beforeMs/measuredMs)
export const LegacyReadingSchema = z.object({
  id: z.string(),
  expectedTime: z.string(),
  beforeMs: z.number().nullable().optional(),
  measuredMs: z.number().nullable().optional(),
  beforeSamples: z.array(z.number()).optional(),
  measurementSamples: z.array(z.number()).optional(),
});

export type LegacyReading = z.infer<typeof LegacyReadingSchema>;

// Which tests are included in a report
export const TestTypeSchema = z.enum(["shutter", "autoExposure", "lightMeter"]);

export type TestType = z.infer<typeof TestTypeSchema>;

// Auto Exposure Schema - before/after are EV errors, where positive is overexposed
export const AutoExposureReadingSchema = z.object({
  id: z.string(),
  ev: z.number(),
  before: z.number().nullable(),
  after: z.number().nullable(),
});

export type AutoExposureReading = z.infer<typeof AutoExposureReadingSchema>;

export const AutoExposureSetSchema = z.object({
  id: z.string(),
  name: z.string(),
  readings: z.array(AutoExposureReadingSchema),
});

export type AutoExposureSet = z.infer<typeof AutoExposureSetSchema>;

export const AutoExposureSchema = z.object({
  tolerance: z.number(),
  showBefore: z.boolean(),
  sets: z.array(AutoExposureSetSchema),
});

export type AutoExposure = z.infer<typeof AutoExposureSchema>;

// Light Meter Schema - an indication is the aperture and speed the meter suggests,
// stored as marked on the camera (e.g. "5.6" and "1/125")
export const MeterIndicationSchema = z.object({
  aperture: z.string(),
  speed: z.string(),
});

export type MeterIndication = z.infer<typeof MeterIndicationSchema>;

export const LightMeterReadingSchema = z.object({
  id: z.string(),
  ev: z.number(),
  before: MeterIndicationSchema,
  after: MeterIndicationSchema,
});

export type LightMeterReading = z.infer<typeof LightMeterReadingSchema>;

export const LightMeterSchema = z.object({
  iso: z.number(),
  tolerance: z.number(),
  showBefore: z.boolean(),
  readings: z.array(LightMeterReadingSchema),
});

export type LightMeter = z.infer<typeof LightMeterSchema>;

// Exporting a PDF used to replace each action with an object that still held its
// text, so accept those too and turn them back into plain text
const ActionSchema = z.union([
  z.string(),
  z.object({ text: z.string() }).transform(({ text }) => text),
]);

export function repairActions(actions: unknown[]): string[] {
  return actions.flatMap((action) => {
    const result = ActionSchema.safeParse(action);
    return result.success ? [result.data] : [];
  });
}

// Report Schema - the core report data structure used for both JSON export/import and localStorage
// Uses LegacyReadingSchema to support importing old format files
export const ReportSchema = z.object({
  metadata: CameraMetadataSchema,
  readings: z.array(LegacyReadingSchema),
  actions: z.array(ActionSchema).default([]),
  notes: z.string().default(""),
  showBeforeColumn: z.boolean().optional(),
  showMultipleMeasurements: z.boolean().optional(),
  enabledTests: z.array(TestTypeSchema).optional(),
  autoExposure: AutoExposureSchema.optional(),
  lightMeter: LightMeterSchema.optional(),
  exportedAt: z.string().optional(),
});

export type Report = z.infer<typeof ReportSchema>;

// Stored Camera Schema (for localStorage)
export const StoredCameraSchema = z.object({
  id: z.string(),
  metadata: CameraMetadataSchema,
  readings: z.array(ShutterReadingSchema),
  actions: z.array(z.string()),
  notes: z.string(),
  showBeforeColumn: z.boolean(),
  showMultipleMeasurements: z.boolean(),
  enabledTests: z.array(TestTypeSchema),
  autoExposure: AutoExposureSchema,
  lightMeter: LightMeterSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type StoredCamera = z.infer<typeof StoredCameraSchema>;

// Stored Data Schema (full localStorage structure)
export const StoredDataSchema = z.object({
  version: z.number(),
  currentCameraId: z.string(),
  cameras: z.record(z.string(), StoredCameraSchema),
});

export type StoredData = z.infer<typeof StoredDataSchema>;

// Helper function to migrate a legacy reading to the current format
export function migrateReading(reading: LegacyReading): ShutterReading {
  // Check if already in new format
  if (Array.isArray(reading.beforeSamples) && Array.isArray(reading.measurementSamples)) {
    return {
      id: reading.id,
      expectedTime: reading.expectedTime,
      beforeSamples: reading.beforeSamples,
      measurementSamples: reading.measurementSamples,
    };
  }
  // Migrate from old format
  const beforeSamples: number[] = reading.beforeMs != null ? [reading.beforeMs] : [];
  const measurementSamples: number[] = reading.measuredMs != null ? [reading.measuredMs] : [];
  return {
    id: reading.id,
    expectedTime: reading.expectedTime,
    beforeSamples,
    measurementSamples,
  };
}

// Parse and validate a report
export function parseReport(data: unknown): Report {
  return ReportSchema.parse(data);
}

// Safe parse that returns a result object instead of throwing
export function safeParseReport(data: unknown) {
  return ReportSchema.safeParse(data);
}
