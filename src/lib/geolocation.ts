import {
  checkPermissions,
  getCurrentPosition,
  requestPermissions,
} from "@tauri-apps/plugin-geolocation";
import { isTauriRuntime } from "../db/tauriExecutor";

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export type GeoErrorCode = "PERMISSION_DENIED" | "TIMEOUT" | "UNAVAILABLE" | "UNKNOWN";

export class GeolocationError extends Error {
  readonly code: GeoErrorCode;

  constructor(code: GeoErrorCode, message: string) {
    super(message);
    this.name = "GeolocationError";
    this.code = code;
  }
}

export async function detectCurrentLocation(timeoutMs = 10000): Promise<GeoCoordinates> {
  if (isTauriRuntime()) {
    try {
      let permissions = await checkPermissions();
      if (
        permissions.location === "prompt" ||
        permissions.location === "prompt-with-rationale"
      ) {
        permissions = await requestPermissions(["location"]);
      }

      if (permissions.location !== "granted") {
        throw new GeolocationError(
          "PERMISSION_DENIED",
          "Izin lokasi ditolak. Kamu tetap bisa geser pin secara manual di peta."
        );
      }

      const pos = await getCurrentPosition({
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15000,
      });

      return {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
    } catch (err) {
      if (err instanceof GeolocationError) throw err;
      throw new GeolocationError(
        "UNAVAILABLE",
        "GPS tidak merespons. Silakan gunakan mode Manual Pinpoint."
      );
    }
  }

  // Browser / WebView fallback
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    throw new GeolocationError(
      "UNAVAILABLE",
      "Perangkat tidak mendukung GPS. Gunakan mode Manual Pinpoint."
    );
  }

  return new Promise<GeoCoordinates>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new GeolocationError(
              "PERMISSION_DENIED",
              "Izin lokasi ditolak. Kamu tetap bisa geser pin secara manual di peta."
            )
          );
          return;
        }
        if (err.code === err.TIMEOUT) {
          reject(
            new GeolocationError(
              "TIMEOUT",
              "Kunci GPS terlalu lama. Coba lagi atau geser pin manual."
            )
          );
          return;
        }
        reject(
          new GeolocationError(
            "UNAVAILABLE",
            "Lokasi saat ini tidak tersedia. Gunakan mode Manual Pinpoint."
          )
        );
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15000,
      }
    );
  });
}
