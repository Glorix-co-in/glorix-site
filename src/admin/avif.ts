import { default as encode, init } from "@jsquash/avif/encode";
// Vite emits the WASM encoder as a hashed asset; we hand it to Emscripten.
import avifEncoderWasm from "@jsquash/avif/codec/enc/avif_enc.wasm?url";

/** Longest edge of the uploaded image; matches the previous server pipeline. */
const maxDimension = 2400;
/** Refuse absurd inputs so a huge photo cannot exhaust the browser tab. */
export const maxSourceBytes = 20 * 1024 * 1024;
export const maxSourcePixels = 40_000_000;
/** UploadThing route limit for the converted AVIF. */
export const maxUploadBytes = 4 * 1024 * 1024;

const sourceTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];

let ready: Promise<void> | null = null;

function prepare(): Promise<void> {
  ready ??= (async () => {
    const response = await fetch(avifEncoderWasm);
    if (!response.ok) throw new Error("Unable to load image converter.");
    const module = await WebAssembly.compileStreaming(response);
    await init(module as never);
  })();
  return ready;
}

export class ImageConversionError extends Error {}

/**
 * Convert a JPEG/PNG/WebP/AVIF image to a downscaled AVIF `File`, entirely in
 * the browser using the WASM libavif encoder. Nothing is sent anywhere yet.
 */
export async function convertToAvif(
  source: File,
  outputName: string,
  quality = 50,
): Promise<File> {
  if (!sourceTypes.includes(source.type))
    throw new ImageConversionError("Use a JPEG, PNG, WebP or AVIF image.");
  if (source.size === 0 || source.size > maxSourceBytes)
    throw new ImageConversionError(
      `Choose an image under ${Math.round(maxSourceBytes / 1024 / 1024)} MB.`,
    );

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source, {
      imageOrientation: "from-image",
    });
  } catch {
    throw new ImageConversionError("Unable to read this image.");
  }
  if (bitmap.width * bitmap.height > maxSourcePixels) {
    bitmap.close();
    throw new ImageConversionError("Image is too large.");
  }

  try {
    await prepare();

    const scale = Math.min(
      1,
      maxDimension / bitmap.width,
      maxDimension / bitmap.height,
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new ImageConversionError("Unable to read this image.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);

    let output = await encode(pixels, { quality });
    // Re-encode once at a lower quality if we would exceed the upload limit.
    if (output.byteLength > maxUploadBytes - 64 * 1024)
      output = await encode(pixels, { quality: Math.max(20, quality - 25) });

    return new File([output], outputName, { type: "image/avif" });
  } catch (error) {
    if (error instanceof ImageConversionError) throw error;
    throw new ImageConversionError(
      error instanceof Error ? error.message : "Unable to convert image.",
    );
  } finally {
    bitmap.close();
  }
}
