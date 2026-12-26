// Shrinks photos in the browser before upload, so they fit the free
// plan's storage and bandwidth. A 4 MB phone photo becomes ~150–300 KB.

const MAX_DIMENSION = 1440; // longest side, in pixels
const QUALITY = 0.8;
export const MAX_INPUT_BYTES = 20 * 1024 * 1024; // reject anything over 20 MB

export type CompressedImage = {
  blob: Blob;
  extension: "webp" | "jpg";
};

export async function compressImage(file: File): Promise<CompressedImage> {
  // createImageBitmap also applies the photo's rotation (EXIF), so
  // phone pictures don't end up sideways.
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Canvas is not supported in this browser.");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // WebP is smallest. Some browsers (older Safari) can't create WebP and
  // silently return PNG instead — fall back to JPEG in that case.
  const webp = await toBlob(canvas, "image/webp");
  if (webp?.type === "image/webp") {
    return { blob: webp, extension: "webp" };
  }

  const jpeg = await toBlob(canvas, "image/jpeg");
  if (!jpeg) {
    throw new Error("Could not compress this image.");
  }
  return { blob: jpeg, extension: "jpg" };
}

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, QUALITY)
  );
}
