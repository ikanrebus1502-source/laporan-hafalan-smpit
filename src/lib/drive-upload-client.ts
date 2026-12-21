export type UploadCategory =
  | "school_logo"
  | "school_signature"
  | "school_coordinator_signature"
  | "school_banner"
  | "student_photo"
  | "teacher_avatar"
  | "import_students"
  | "certificate_pdf";

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Mengompresi gambar di browser menggunakan HTML5 Canvas sebelum diunggah ke Drive/GAS.
 * - Foto (JPG/WebP) diubah ke lebar maks. 1280px kualitas 0.80 (~80-200 KB).
 * - Khusus PNG transparan (logo/TTD) mempertahankan format image/png agar tidak berlatar hitam.
 */
export async function compressImageInBrowser(
  file: File,
  options?: { maxWidth?: number; quality?: number; preserveTransparency?: boolean }
): Promise<{ file: File; originalBytes: number; compressedBytes: number }> {
  const originalBytes = file.size;
  if (!file.type.startsWith("image/")) {
    return { file, originalBytes, compressedBytes: originalBytes };
  }

  const maxWidth = options?.maxWidth ?? 1280;
  const quality = options?.quality ?? 0.8;
  const keepPng =
    Boolean(options?.preserveTransparency) && file.type === "image/png";

  const imageBitmap = await createImageBitmap(file);
  const scale =
    imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const targetWidth = Math.max(1, Math.round(imageBitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    imageBitmap.close();
    return { file, originalBytes, compressedBytes: originalBytes };
  }

  if (!keepPng) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const outputMime = keepPng ? "image/png" : "image/webp";
  const outputExt = keepPng ? "png" : "webp";

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), outputMime, keepPng ? undefined : quality);
  });

  if (!blob || blob.size >= originalBytes) {
    // Jika hasil kompresi tidak lebih kecil, pakai file asli
    return { file, originalBytes, compressedBytes: originalBytes };
  }

  const baseName = file.name.replace(/\.[^/.]+$/, "");
  const compressedFile = new File([blob], `${baseName}.${outputExt}`, {
    type: outputMime,
  });

  return {
    file: compressedFile,
    originalBytes,
    compressedBytes: compressedFile.size,
  };
}
