const MAX_SIDE = 2000;

/**
 * Redraws a photo as a smaller JPEG in the browser. Besides saving data, this
 * leaves behind the location and camera details phones hide in the file.
 */
export async function shrinkPhoto(file: File, maxSide = MAX_SIDE, square = false): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    // A square keeps the middle of the photo.
    const width = square ? Math.min(image.width, image.height) : image.width;
    const height = square ? width : image.height;
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas");
    context.fillStyle = "#fff"; // JPEG has no transparency.
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.width - width) / 2, (image.height - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/jpeg", 0.85));
  } finally {
    image.close();
  }
}
