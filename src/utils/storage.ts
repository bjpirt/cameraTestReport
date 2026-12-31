import { createEmptyCameraMetadata, type LiveDataMode } from "../types/CameraMetadata";
import { createDefaultReadings } from "../types/ShutterReading";
import { createDefaultAutoExposure } from "../types/AutoExposure";
import { createDefaultLightMeter } from "../types/LightMeter";
import { DEFAULT_ENABLED_TESTS } from "../types/TestType";
import {
  type StoredCamera,
  type StoredData,
  type ShutterReading,
  type LegacyReading,
  type Report,
  migrateReading,
  repairActions,
} from "../schemas/reportSchema";

const STORAGE_KEY = "cameraTestReport";
const CURRENT_VERSION = 1;

// Re-export types for consumers
export type { StoredCamera, StoredData };

function createCamera(id: string, liveDataMode?: LiveDataMode): StoredCamera {
  const now = new Date().toISOString();
  return {
    id,
    metadata: createEmptyCameraMetadata(liveDataMode),
    readings: createDefaultReadings(),
    actions: [],
    notes: "",
    showBeforeColumn: false,
    showMultipleMeasurements: liveDataMode === "reveni",
    enabledTests: DEFAULT_ENABLED_TESTS,
    autoExposure: createDefaultAutoExposure(),
    lightMeter: createDefaultLightMeter(),
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultStoredData(): StoredData {
  const defaultId = generateCameraId();
  return {
    version: CURRENT_VERSION,
    currentCameraId: defaultId,
    cameras: {
      [defaultId]: createCamera(defaultId),
    },
  };
}

export function generateCameraId(): string {
  return `camera-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadData(): StoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultStoredData();
    }
    const parsed = JSON.parse(raw);
    if (!isValidStoredData(parsed)) {
      return createDefaultStoredData();
    }
    return migrateData(parsed);
  } catch {
    return createDefaultStoredData();
  }
}

function migrateData(data: StoredData): StoredData {
  // Add missing fields to cameras for backwards compatibility
  for (const cameraId of Object.keys(data.cameras)) {
    const camera = data.cameras[cameraId];
    if (!camera.actions) {
      camera.actions = [];
    }
    camera.actions = repairActions(camera.actions);
    if (camera.notes === undefined) {
      camera.notes = "";
    }
    if (camera.showBeforeColumn === undefined) {
      camera.showBeforeColumn = false;
    }
    if (camera.showMultipleMeasurements === undefined) {
      camera.showMultipleMeasurements = false;
    }
    if (camera.enabledTests === undefined) {
      camera.enabledTests = DEFAULT_ENABLED_TESTS;
    }
    if (camera.autoExposure === undefined) {
      camera.autoExposure = createDefaultAutoExposure();
    }
    if (camera.lightMeter === undefined) {
      camera.lightMeter = createDefaultLightMeter();
    }
    // Add createdTimestamp if missing (use createdAt as fallback)
    if (!camera.metadata.createdTimestamp) {
      camera.metadata.createdTimestamp = camera.createdAt;
    }
    // Migrate readings from old format (beforeMs/measuredMs) to new format (arrays)
    camera.readings = camera.readings.map((reading) => {
      return migrateReading(reading as unknown as LegacyReading);
    });
  }
  return data;
}

export function saveData(data: StoredData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function clearData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getCurrentCamera(data: StoredData): StoredCamera {
  return data.cameras[data.currentCameraId];
}

export function updateCurrentCamera(
  data: StoredData,
  updates: Partial<Omit<StoredCamera, "id" | "createdAt" | "updatedAt">>
): StoredData {
  const camera = data.cameras[data.currentCameraId];
  return {
    ...data,
    cameras: {
      ...data.cameras,
      [data.currentCameraId]: {
        ...camera,
        ...updates,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function addCamera(data: StoredData, liveDataMode?: LiveDataMode): StoredData {
  const newId = generateCameraId();
  return {
    ...data,
    currentCameraId: newId,
    cameras: {
      ...data.cameras,
      [newId]: createCamera(newId, liveDataMode),
    },
  };
}

export function deleteCamera(data: StoredData, cameraId: string): StoredData {
  const cameraIds = Object.keys(data.cameras);

  // If deleting the last camera, create a new empty one
  if (cameraIds.length <= 1) {
    const newId = generateCameraId();
    return {
      ...data,
      currentCameraId: newId,
      cameras: {
        [newId]: createCamera(newId),
      },
    };
  }

  const { [cameraId]: _deleted, ...remainingCameras } = data.cameras;
  void _deleted; // Intentionally unused - we're removing this camera

  // If deleting the current camera, switch to another one
  let newCurrentId = data.currentCameraId;
  if (cameraId === data.currentCameraId) {
    const remainingIds = Object.keys(remainingCameras);
    newCurrentId = remainingIds[0];
  }

  return {
    ...data,
    currentCameraId: newCurrentId,
    cameras: remainingCameras,
  };
}

export function switchCamera(data: StoredData, cameraId: string): StoredData {
  if (!(cameraId in data.cameras)) {
    return data;
  }
  return {
    ...data,
    currentCameraId: cameraId,
  };
}

export function getAllCameras(data: StoredData): StoredCamera[] {
  return Object.values(data.cameras);
}

export function importCamera(
  data: StoredData,
  importedData: Report
): StoredData {
  const newId = generateCameraId();
  const now = new Date().toISOString();

  // Migrate readings from old format if needed
  const migratedReadings: ShutterReading[] = importedData.readings.map(migrateReading);

  return {
    ...data,
    currentCameraId: newId,
    cameras: {
      ...data.cameras,
      [newId]: {
        id: newId,
        metadata: importedData.metadata,
        readings: migratedReadings,
        actions: importedData.actions,
        notes: importedData.notes,
        showBeforeColumn: importedData.showBeforeColumn ?? false,
        showMultipleMeasurements: importedData.showMultipleMeasurements ?? false,
        enabledTests: importedData.enabledTests ?? DEFAULT_ENABLED_TESTS,
        autoExposure: importedData.autoExposure ?? createDefaultAutoExposure(),
        lightMeter: importedData.lightMeter ?? createDefaultLightMeter(),
        createdAt: now,
        updatedAt: now,
      },
    },
  };
}

function isValidStoredData(data: unknown): data is StoredData {
  if (typeof data !== "object" || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.version !== "number") return false;
  if (typeof obj.currentCameraId !== "string") return false;
  if (typeof obj.cameras !== "object" || obj.cameras === null) return false;
  // Check that currentCameraId exists in cameras
  const cameras = obj.cameras as Record<string, unknown>;
  if (!(obj.currentCameraId in cameras)) return false;
  return true;
}
