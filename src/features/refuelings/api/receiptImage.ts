import { type ImageRef, ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { RECEIPT_JPEG_QUALITY, receiptResize } from "../logic/receiptImage";

/**
 * Re-encodes the camera photo into a new JPEG file and returns its URI (ADR 0019). Decoding and
 * saving again drops all metadata, above all the GPS position the camera app may have stored in
 * the EXIF data; the image is also shrunk to a size that is enough to read a receipt. Only this
 * file is uploaded, never the original.
 */
export async function reencodeReceiptImage(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  // The rendered images are native objects, too: release them with the context.
  const rendered: ImageRef[] = [];
  try {
    const original = await context.renderAsync();
    rendered.push(original);
    const resize = receiptResize(original.width, original.height);
    const image = resize ? await context.resize(resize).renderAsync() : original;
    if (image !== original) rendered.push(image);
    const saved = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: RECEIPT_JPEG_QUALITY,
    });
    return saved.uri;
  } finally {
    context.release();
    rendered.forEach((image) => image.release());
  }
}
