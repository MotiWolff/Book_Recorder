/**
 * Shrink a photo on the phone before uploading: at most 900px tall, as JPEG.
 * A cover then takes about 100 KB instead of several MB, and uploads quickly.
 * Loading through an <img> works on every iPhone, including HEIC photos, and
 * keeps the photo the right way up.
 */
export async function shrinkImage(file: File, maxHeight = 900): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error("לא הצלחתי לקרוא את התמונה.");
    });
    const scale = Math.min(1, maxHeight / img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("לא הצלחתי לקרוא את התמונה."))), "image/jpeg", 0.85),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
