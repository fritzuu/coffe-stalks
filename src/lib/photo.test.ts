import { describe, expect, it } from "vitest";
import {
  buildPhotoFileName,
  calculateScaledDimensions,
  compressWithEncoder,
  PHOTO_MAX_WIDTH,
  PHOTO_TARGET_MAX_BYTES,
  PhotoError,
  validateImageFile,
} from "./photo";

describe("Photo compression & storage utilities", () => {
  it("validates allowed mime types and rejects empty/oversized files", () => {
    expect(() =>
      validateImageFile({ name: "kopi.jpg", type: "image/jpeg", size: 120_000 })
    ).not.toThrow();

    expect(() =>
      validateImageFile({ name: "doc.pdf", type: "application/pdf", size: 50_000 })
    ).toThrow(PhotoError);

    expect(() =>
      validateImageFile({ name: "empty.jpg", type: "image/jpeg", size: 0 })
    ).toThrow(PhotoError);

    expect(() =>
      validateImageFile({
        name: "huge.png",
        type: "image/png",
        size: 30 * 1024 * 1024,
      })
    ).toThrow(PhotoError);
  });

  it("scales down large images while preserving aspect ratio and never upscales", () => {
    expect(calculateScaledDimensions(4000, 3000)).toEqual({
      width: PHOTO_MAX_WIDTH,
      height: 960,
    });
    expect(calculateScaledDimensions(800, 600)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it("builds safe deterministic photo paths", () => {
    const path = buildPhotoFileName(
      "plc_123/../../evil",
      "coffee",
      "image/jpeg",
      1700000000000
    );
    expect(path).toBe("photos/plc_123evil_coffee_1700000000000.jpg");
  });

  it("steps down quality until compressed size fits under 300KB target", async () => {
    const qualitiesTried: number[] = [];

    const result = await compressWithEncoder(4032, 3024, {
      async encode(_w, _h, _mime, quality) {
        qualitiesTried.push(quality);
        // Simulate large photo (>3MB raw) stepping down by quality
        const simulatedSize = quality > 0.7 ? 420 * 1024 : 210 * 1024;
        return new Uint8Array(simulatedSize);
      },
    });

    expect(result.width).toBe(PHOTO_MAX_WIDTH);
    expect(result.height).toBe(960);
    expect(result.sizeBytes).toBeLessThanOrEqual(PHOTO_TARGET_MAX_BYTES);
    expect(qualitiesTried).toEqual([0.82, 0.72, 0.62]);
  });
});
