import { BaseDirectory, mkdir, readFile, remove, writeFile } from "@tauri-apps/plugin-fs";
import { isTauriRuntime } from "../db/tauriExecutor";

export type PhotoKind = "coffee" | "interior";

export const PHOTO_MAX_WIDTH = 1280;
export const PHOTO_TARGET_MAX_BYTES = 300 * 1024;
export const PHOTO_MAX_RAW_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const photoDataUrlCache = new Map<string, string>();

export class PhotoError extends Error {
  readonly code: "INVALID_TYPE" | "TOO_LARGE" | "EMPTY" | "DECODE_FAILED" | "STORAGE_FAILED";

  constructor(
    code: "INVALID_TYPE" | "TOO_LARGE" | "EMPTY" | "DECODE_FAILED" | "STORAGE_FAILED",
    message: string
  ) {
    super(message);
    this.name = "PhotoError";
    this.code = code;
  }
}

export interface CompressedPhoto {
  bytes: Uint8Array;
  mimeType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
  sizeBytes: number;
}

export interface ImageEncoder {
  encode(
    width: number,
    height: number,
    mimeType: "image/webp" | "image/jpeg",
    quality: number
  ): Promise<Uint8Array>;
}

export function validateImageFile(file: Pick<File, "type" | "size" | "name">): void {
  if (!file || file.size <= 0) {
    throw new PhotoError("EMPTY", "File foto kosong atau tidak terbaca.");
  }
  const normalizedType = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(normalizedType)) {
    throw new PhotoError(
      "INVALID_TYPE",
      "Format foto harus JPG, PNG, atau WebP."
    );
  }
  if (file.size > PHOTO_MAX_RAW_BYTES) {
    throw new PhotoError(
      "TOO_LARGE",
      "Ukuran foto terlalu besar (maksimal 25MB sebelum kompresi)."
    );
  }
}

export function calculateScaledDimensions(
  width: number,
  height: number,
  maxWidth = PHOTO_MAX_WIDTH
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    throw new PhotoError("DECODE_FAILED", "Dimensi foto tidak valid.");
  }
  if (width <= maxWidth) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const ratio = maxWidth / width;
  return {
    width: maxWidth,
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export function buildPhotoFileName(
  placeId: string,
  kind: PhotoKind,
  mimeType: "image/webp" | "image/jpeg",
  timestamp = Date.now()
): string {
  const safeId = placeId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "place";
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return `photos/${safeId}_${kind}_${timestamp}.${ext}`;
}

export async function compressWithEncoder(
  sourceWidth: number,
  sourceHeight: number,
  encoder: ImageEncoder,
  options?: {
    maxWidth?: number;
    targetMaxBytes?: number;
    preferredMime?: "image/webp" | "image/jpeg";
  }
): Promise<CompressedPhoto> {
  const maxWidth = options?.maxWidth ?? PHOTO_MAX_WIDTH;
  const targetMaxBytes = options?.targetMaxBytes ?? PHOTO_TARGET_MAX_BYTES;
  const mimeType = options?.preferredMime ?? "image/jpeg";

  const { width, height } = calculateScaledDimensions(
    sourceWidth,
    sourceHeight,
    maxWidth
  );

  const qualities = [0.82, 0.72, 0.62, 0.52, 0.42];
  let bestBytes: Uint8Array | null = null;

  for (const quality of qualities) {
    const encoded = await encoder.encode(width, height, mimeType, quality);
    bestBytes = encoded;
    if (encoded.byteLength <= targetMaxBytes) {
      break;
    }
  }

  if (!bestBytes || bestBytes.byteLength === 0) {
    throw new PhotoError("DECODE_FAILED", "Gagal mengompres foto.");
  }

  return {
    bytes: bestBytes,
    mimeType,
    width,
    height,
    sizeBytes: bestBytes.byteLength,
  };
}

async function decodeImageInBrowser(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new PhotoError("DECODE_FAILED", "Gagal membaca gambar yang dipilih."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImageFile(file: File): Promise<CompressedPhoto> {
  validateImageFile(file);
  const img = await decodeImageInBrowser(file);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new PhotoError("DECODE_FAILED", "Canvas 2D tidak tersedia.");
  }

  const encoder: ImageEncoder = {
    async encode(width, height, mimeType, quality) {
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mimeType, quality)
      );
      if (!blob) {
        throw new PhotoError("DECODE_FAILED", "Gagal mengekspor hasil kompresi.");
      }
      const buffer = await blob.arrayBuffer();
      return new Uint8Array(buffer);
    },
  };

  return compressWithEncoder(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    encoder,
    { preferredMime: "image/jpeg" }
  );
}

export function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

export async function saveCompressedPhoto(
  placeId: string,
  kind: PhotoKind,
  compressed: CompressedPhoto
): Promise<string> {
  const relativePath = buildPhotoFileName(placeId, kind, compressed.mimeType);
  const dataUrl = bytesToDataUrl(compressed.bytes, compressed.mimeType);

  if (!isTauriRuntime()) {
    return dataUrl;
  }

  try {
    await mkdir("photos", { baseDir: BaseDirectory.AppLocalData, recursive: true });
    await writeFile(relativePath, compressed.bytes, {
      baseDir: BaseDirectory.AppLocalData,
    });
    photoDataUrlCache.set(relativePath, dataUrl);
    return relativePath;
  } catch (error) {
    throw new PhotoError(
      "STORAGE_FAILED",
      `Gagal menyimpan foto lokal: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function resolvePhotoSrc(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  if (
    path.startsWith("data:") ||
    path.startsWith("http") ||
    path.startsWith("blob:") ||
    path.startsWith("/")
  ) {
    return path;
  }

  const cached = photoDataUrlCache.get(path);
  if (cached) return cached;

  if (!isTauriRuntime()) {
    return null;
  }

  try {
    const bytes = await readFile(path, { baseDir: BaseDirectory.AppLocalData });
    const mime = path.endsWith(".webp") ? "image/webp" : "image/jpeg";
    const dataUrl = bytesToDataUrl(bytes, mime);
    photoDataUrlCache.set(path, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

export async function deleteStoredPhotos(paths: string[]): Promise<void> {
  for (const path of paths) {
    photoDataUrlCache.delete(path);
    if (!isTauriRuntime()) continue;
    if (!path || path.startsWith("data:") || path.startsWith("http")) continue;
    try {
      await remove(path, { baseDir: BaseDirectory.AppLocalData });
    } catch {
      // Ignore missing files when cleaning up deleted visits/places
    }
  }
}
