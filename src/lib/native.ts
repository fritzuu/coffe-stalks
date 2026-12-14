import { invoke } from "@tauri-apps/api/core";
import { isTauriRuntime } from "../db/tauriExecutor";

export interface AlbumStorageStats {
  photoCount: number;
  exportCount: number;
  backupCount: number;
  totalBytes: number;
  appDataDir: string;
  platform: string;
}

export interface SavedArtifactResult {
  filePath: string;
  fileName: string;
  sizeBytes: number;
}

export interface BackupValidationSummary {
  valid: boolean;
  schemaVersion: number;
  placeCount: number;
  visitCount: number;
  ownerName: string;
}

export function triggerHaptic(kind: "flip" | "stamp" | "light"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    if (kind === "stamp") {
      navigator.vibrate([18, 25, 32]);
    } else if (kind === "flip") {
      navigator.vibrate(10);
    } else {
      navigator.vibrate(6);
    }
  } catch {
    // Ignore on platforms where vibrate is blocked
  }
}

export async function getNativeStorageStats(): Promise<AlbumStorageStats | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invoke<AlbumStorageStats>("get_album_storage_stats");
  } catch {
    return null;
  }
}

export async function savePngArtifactNative(
  filename: string,
  blob: Blob
): Promise<SavedArtifactResult | null> {
  if (!isTauriRuntime()) return null;
  const buf = await blob.arrayBuffer();
  const bytes = Array.from(new Uint8Array(buf));
  return invoke<SavedArtifactResult>("save_png_artifact", {
    filename,
    bytes,
  });
}

export async function writeAlbumBackupNative(
  rawJson: string
): Promise<SavedArtifactResult | null> {
  if (!isTauriRuntime()) return null;
  return invoke<SavedArtifactResult>("write_album_backup", {
    rawJson,
  });
}

export async function validateAlbumBackupNative(
  rawJson: string
): Promise<BackupValidationSummary | null> {
  if (!isTauriRuntime()) return null;
  return invoke<BackupValidationSummary>("validate_album_backup", {
    rawJson,
  });
}

export async function openGoogleMapsNative(
  latitude: number,
  longitude: number,
  label?: string
): Promise<void> {
  if (isTauriRuntime()) {
    await invoke<string>("open_maps_location", {
      latitude,
      longitude,
      label: label ?? null,
    });
    return;
  }
  const scheme = "https";
  const host = "www.google.com";
  const url = `${scheme}://${host}/maps/search/?api=1&query=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
