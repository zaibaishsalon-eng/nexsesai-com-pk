import { describe, expect, it } from "vitest";
import {
  COMPRESSION_QUALITY,
  MAX_PHOTO_BYTES,
  MIN_PHOTO_BYTES,
  enhancePixels,
  isValidPhotoSize,
} from "./photoProcessing";

describe("browser photo processing", () => {
  it("accepts uploads from 1 KB through 50 MB, inclusive", () => {
    expect(MIN_PHOTO_BYTES).toBe(1024);
    expect(MAX_PHOTO_BYTES).toBe(50 * 1024 * 1024);
    expect(isValidPhotoSize(1023)).toBe(false);
    expect(isValidPhotoSize(1024)).toBe(true);
    expect(isValidPhotoSize(50 * 1024 * 1024)).toBe(true);
    expect(isValidPhotoSize(50 * 1024 * 1024 + 1)).toBe(false);
  });

  it("uses the three named compression levels", () => {
    expect(COMPRESSION_QUALITY.low).toBe(0.48);
    expect(COMPRESSION_QUALITY.medium).toBe(0.7);
    expect(COMPRESSION_QUALITY.high).toBe(0.86);
  });

  it("stretches dark and bright tones while preserving alpha", () => {
    const pixels = new Uint8ClampedArray(3 * 3 * 4);
    for (let index = 0; index < pixels.length; index += 4) {
      pixels[index] = 30;
      pixels[index + 1] = 30;
      pixels[index + 2] = 30;
      pixels[index + 3] = 255;
    }
    pixels[16] = 200;
    pixels[17] = 200;
    pixels[18] = 200;

    const result = enhancePixels(pixels, 3, 3);
    expect(result[0]).toBe(0);
    expect(result[16]).toBe(255);
    expect(result[19]).toBe(255);
  });

  it("produces different processing strengths for normal, high, and Nexses modes", () => {
    const pixels = new Uint8ClampedArray(5 * 5 * 4);
    for (let index = 0; index < pixels.length; index += 4) {
      const pixel = index / 4;
      pixels[index] = 45 + pixel * 4;
      pixels[index + 1] = 70 + pixel * 3;
      pixels[index + 2] = 105 + pixel * 2;
      pixels[index + 3] = 255;
    }
    pixels[48] = 250;
    pixels[49] = 245;
    pixels[50] = 220;
    const normal = enhancePixels(pixels, 5, 5, "normal");
    const high = enhancePixels(pixels, 5, 5, "high");
    const nexs = enhancePixels(pixels, 5, 5, "nexses");
    expect(Array.from(normal)).not.toEqual(Array.from(high));
    expect(Array.from(high)).not.toEqual(Array.from(nexs));
  });
});