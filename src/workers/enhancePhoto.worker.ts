import { enhancePixels, type EnhancementMode } from "../lib/photoProcessing";

type EnhanceMessage = { pixels: ArrayBuffer; width: number; height: number; mode: EnhancementMode };
const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<EnhanceMessage>) => void) | null;
  postMessage: (message: ArrayBuffer, transfer: Transferable[]) => void;
};

workerScope.onmessage = (event) => {
  const result = enhancePixels(new Uint8ClampedArray(event.data.pixels), event.data.width, event.data.height, event.data.mode);
  workerScope.postMessage(result.buffer, [result.buffer]);
};