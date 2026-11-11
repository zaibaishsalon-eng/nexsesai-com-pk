export const MIN_PHOTO_BYTES = 1024;
export const MAX_PHOTO_BYTES = 50 * 1024 * 1024;
export const PHOTO_PROCESSING_MAX_DIMENSION = 2400;
export const PHOTO_COMPRESSION_MAX_DIMENSION = 4096;

export const COMPRESSION_QUALITY = {
  low: 0.48,
  medium: 0.7,
  high: 0.86,
} as const;

export type CompressionQuality = keyof typeof COMPRESSION_QUALITY;

export const isValidPhotoSize = (size: number) =>
  size >= MIN_PHOTO_BYTES && size <= MAX_PHOTO_BYTES;

export const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const blurPixels = (pixels: Uint8ClampedArray, width: number, height: number) => {
  const blurred = new Float32Array(pixels.length);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(width - 1, x + 1);
      const out = (y * width + x) * 4;
      let count = 0;
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) {
          const index = (yy * width + xx) * 4;
          red += pixels[index];
          green += pixels[index + 1];
          blue += pixels[index + 2];
          count++;
        }
      }
      blurred[out] = red / count;
      blurred[out + 1] = green / count;
      blurred[out + 2] = blue / count;
      blurred[out + 3] = pixels[out + 3];
    }
  }
  return blurred;
};

const percentile = (histogram: Uint32Array, count: number, fraction: number) => {
  const target = Math.floor(count * fraction);
  let seen = 0;
  for (let value = 0; value < histogram.length; value++) {
    seen += histogram[value];
    if (seen > target) return value;
  }
  return histogram.length - 1;
};

/** Denoises flat regions, stretches luminance contrast, then applies an unsharp mask. */
export const enhancePixels = (source: Uint8ClampedArray, width: number, height: number) => {
  if (width < 1 || height < 1 || source.length !== width * height * 4) {
    throw new Error("Invalid image pixel data");
  }

  const firstBlur = blurPixels(source, width, height);
  const denoised = new Uint8ClampedArray(source.length);
  const histogram = new Uint32Array(256);
  const pixelCount = width * height;

  for (let index = 0; index < source.length; index += 4) {
    const difference = (
      Math.abs(source[index] - firstBlur[index]) +
      Math.abs(source[index + 1] - firstBlur[index + 1]) +
      Math.abs(source[index + 2] - firstBlur[index + 2])
    ) / 3;
    const blurWeight = difference < 22 ? 0.62 : 0.12;
    const red = source[index] * (1 - blurWeight) + firstBlur[index] * blurWeight;
    const green = source[index + 1] * (1 - blurWeight) + firstBlur[index + 1] * blurWeight;
    const blue = source[index + 2] * (1 - blurWeight) + firstBlur[index + 2] * blurWeight;
    denoised[index] = red;
    denoised[index + 1] = green;
    denoised[index + 2] = blue;
    denoised[index + 3] = source[index + 3];
    const luminance = Math.round(red * 0.2126 + green * 0.7152 + blue * 0.0722);
    histogram[luminance]++;
  }

  const low = percentile(histogram, pixelCount, 0.01);
  const high = percentile(histogram, pixelCount, 0.99);
  const contrastRange = Math.max(1, high - low);
  const contrastScale = 255 / contrastRange;
  const contrasted = new Uint8ClampedArray(source.length);

  for (let index = 0; index < source.length; index += 4) {
    contrasted[index] = (denoised[index] - low) * contrastScale;
    contrasted[index + 1] = (denoised[index + 1] - low) * contrastScale;
    contrasted[index + 2] = (denoised[index + 2] - low) * contrastScale;
    contrasted[index + 3] = source[index + 3];
  }

  const sharpenBlur = blurPixels(contrasted, width, height);
  const result = new Uint8ClampedArray(source.length);
  for (let index = 0; index < source.length; index += 4) {
    result[index] = contrasted[index] + 0.65 * (contrasted[index] - sharpenBlur[index]);
    result[index + 1] = contrasted[index + 1] + 0.65 * (contrasted[index + 1] - sharpenBlur[index + 1]);
    result[index + 2] = contrasted[index + 2] + 0.65 * (contrasted[index + 2] - sharpenBlur[index + 2]);
    result[index + 3] = source[index + 3];
  }
  return result;
};

export const enhancePixelsInWorker = (pixels: Uint8ClampedArray, width: number, height: number) => {
  if (typeof Worker === "undefined") return Promise.resolve(enhancePixels(pixels, width, height));

  return new Promise<Uint8ClampedArray>((resolve, reject) => {
    const worker = new Worker(new URL("../workers/enhancePhoto.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<ArrayBuffer>) => {
      worker.terminate();
      resolve(new Uint8ClampedArray(event.data));
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("Photo enhancement could not finish in this browser"));
    };
    const copy = pixels.slice().buffer;
    worker.postMessage({ pixels: copy, width, height }, [copy]);
  });
};

export const createPhotoCanvas = async (file: File, maxDimension = PHOTO_PROCESSING_MAX_DIMENSION) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    bitmap.close();
    throw new Error("Canvas processing is not available in this browser");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
};

export const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not create the processed image"));
    }, type, quality);
  });

export const enhancePhotoFile = async (file: File) => {
  const canvas = await createPhotoCanvas(file);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas processing is not available in this browser");
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const processed = await enhancePixelsInWorker(image.data, canvas.width, canvas.height);
  image.data.set(processed);
  context.putImageData(image, 0, 0);
  return { blob: await canvasToBlob(canvas, "image/jpeg", 0.94), width: canvas.width, height: canvas.height };
};

export const compressPhotoFile = async (file: File, quality: CompressionQuality) => {
  const canvas = await createPhotoCanvas(file, PHOTO_COMPRESSION_MAX_DIMENSION);
  const blob = await canvasToBlob(canvas, "image/jpeg", COMPRESSION_QUALITY[quality]);
  return { blob, width: canvas.width, height: canvas.height };
};