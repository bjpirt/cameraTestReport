import type { CameraMetadata } from "../types/CameraMetadata";
import type { StoredCamera } from "../schemas/reportSchema";

export type ReportContent = Omit<StoredCamera, "id" | "createdAt" | "updatedAt">;

export interface ReportData extends ReportContent {
  exportedAt: string;
}

export function buildReportData(report: ReportContent): ReportData {
  return { ...report, exportedAt: new Date().toISOString() };
}

export function downloadReportAsJson(report: ReportContent): void {
  const reportData = buildReportData(report);

  const jsonString = JSON.stringify(reportData, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const filename = generateFilename(report.metadata);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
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

  return `${parts.join("-")}.json`;
}

function sanitizeForFilename(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
