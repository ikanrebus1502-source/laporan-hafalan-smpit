import fs from "fs/promises";
import path from "path";
import type { UploadCategory } from "@/lib/drive-upload-client";

export interface DriveUploadResult {
  fileId: string;
  url: string;
  fileName: string;
  storage: "google_drive" | "local_preview";
  sizeBytes: number;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-excel": "xls",
  "text/csv": "csv",
};

export function validateFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  const b0 = buffer[0];
  const b1 = buffer[1];
  const b2 = buffer[2];
  const b3 = buffer[3];

  if (mimeType === "image/jpeg") {
    return b0 === 0xff && b1 === 0xd8 && b2 === 0xff;
  }
  if (mimeType === "image/png") {
    return b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47;
  }
  if (mimeType === "image/webp") {
    return b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46;
  }
  if (mimeType === "application/pdf") {
    return b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46;
  }
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    return b0 === 0x50 && b1 === 0x4b;
  }
  return true;
}

export async function uploadToDriveOrLocal(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  category: UploadCategory;
  oldFileId?: string | null;
}): Promise<DriveUploadResult> {
  const { buffer, fileName, mimeType, category, oldFileId } = params;
  const gasUrl = process.env.GAS_WEBAPP_URL;

  // 1. Mode Produksi / Google Drive via Google Apps Script
  if (gasUrl) {
    const res = await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "uploadFile",
        secret: process.env.GAS_API_SECRET ?? "",
        category,
        fileName,
        mimeType,
        oldFileId: oldFileId && !oldFileId.startsWith("local:") ? oldFileId : "",
        base64Data: buffer.toString("base64"),
      }),
      redirect: "follow",
    });

    const json = (await res.json()) as {
      ok: boolean;
      fileId?: string;
      url?: string;
      fileName?: string;
      sizeBytes?: number;
      message?: string;
    };

    if (!res.ok || !json.ok || !json.fileId || !json.url) {
      throw new Error(
        json.message || "Gagal mengunggah file ke Google Drive (Apps Script)."
      );
    }

    return {
      fileId: json.fileId,
      url: json.url,
      fileName: json.fileName ?? fileName,
      storage: "google_drive",
      sizeBytes: json.sizeBytes ?? buffer.length,
    };
  }

  // 2. Fallback Mode Preview Lokal: simpan ke public/uploads/<category>/
  const ext = MIME_TO_EXT[mimeType] ?? "bin";
  const safeBase = fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .slice(0, 40);
  const finalName = `${safeBase || category}-${Date.now()}.${ext}`;
  const relDir = path.join("uploads", category);
  const absDir = path.join(process.cwd(), "public", relDir);

  await fs.mkdir(absDir, { recursive: true });
  await fs.writeFile(path.join(absDir, finalName), buffer);

  if (oldFileId && oldFileId.startsWith("local:")) {
    await deleteFromDriveOrLocal(oldFileId);
  }

  const relUrl = `/${relDir.replace(/\\/g, "/")}/${finalName}`;
  return {
    fileId: `local:${relUrl}`,
    url: relUrl,
    fileName: finalName,
    storage: "local_preview",
    sizeBytes: buffer.length,
  };
}

export async function deleteFromDriveOrLocal(fileId: string): Promise<void> {
  if (!fileId) return;

  if (fileId.startsWith("local:")) {
    const rel = fileId.replace(/^local:/, "").replace(/^\/+/, "");
    // Pastikan path tetap di dalam public/uploads
    if (!rel.startsWith("uploads/")) return;
    const absPath = path.join(process.cwd(), "public", rel);
    try {
      await fs.unlink(absPath);
    } catch {
      // Abaikan jika file sudah tidak ada
    }
    return;
  }

  const gasUrl = process.env.GAS_WEBAPP_URL;
  if (!gasUrl) return;

  try {
    await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "deleteFile",
        secret: process.env.GAS_API_SECRET ?? "",
        fileId,
      }),
      redirect: "follow",
    });
  } catch {
    // Log silently, jangan blokir operasi utama
  }
}
