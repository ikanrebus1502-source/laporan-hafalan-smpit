import { NextRequest, NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth/guards";
import {
  deleteFromDriveOrLocal,
  uploadToDriveOrLocal,
  validateFileMagicBytes,
} from "@/lib/gas-drive";
import type { UploadCategory } from "@/lib/drive-upload-client";

const ALLOWED_CATEGORIES: readonly UploadCategory[] = [
  "school_logo",
  "school_signature",
  "school_coordinator_signature",
  "school_banner",
  "student_photo",
  "teacher_avatar",
  "import_students",
  "certificate_pdf",
];

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DOC_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
]);

export async function POST(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff || staff.role !== "admin") {
      return NextResponse.json(
        {
          success: false,
          message: "Hanya Admin yang dapat mengunggah file media & dokumen.",
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const category = String(formData.get("category") ?? "") as UploadCategory;
    const oldFileId = String(formData.get("oldFileId") ?? "").trim() || null;

    if (!ALLOWED_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { success: false, message: "Kategori upload tidak valid." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "Pilih file dari perangkat terlebih dahulu." },
        { status: 400 }
      );
    }

    const isDocCategory =
      category === "import_students" || category === "certificate_pdf";
    const allowedSet = isDocCategory ? DOC_MIMES : IMAGE_MIMES;
    const maxBytes = isDocCategory ? 5 * 1024 * 1024 : 2 * 1024 * 1024;

    if (!allowedSet.has(file.type)) {
      return NextResponse.json(
        {
          success: false,
          message: isDocCategory
            ? "Format dokumen harus PDF, Excel (.xlsx/.xls), atau CSV."
            : "Format gambar harus JPG, PNG, atau WebP.",
        },
        { status: 400 }
      );
    }

    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          success: false,
          message: `Ukuran file terlalu besar (maksimal ${Math.round(maxBytes / 1024 / 1024)} MB).`,
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!validateFileMagicBytes(buffer, file.type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Isi file tidak cocok dengan format yang dipilih.",
        },
        { status: 400 }
      );
    }

    const result = await uploadToDriveOrLocal({
      buffer,
      fileName: file.name,
      mimeType: file.type,
      category,
      oldFileId,
    });

    return NextResponse.json({
      success: true,
      message:
        result.storage === "google_drive"
          ? "Berhasil diunggah ke Google Drive."
          : "Berhasil diunggah (Mode Preview Lokal — siap tersambung ke Google Drive).",
      data: result,
    });
  } catch (err) {
    console.error("[POST /api/upload]", err);
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : "Gagal mengunggah file ke server.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff || staff.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Akses ditolak." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as { fileId?: string };
    if (body.fileId) {
      await deleteFromDriveOrLocal(body.fileId);
    }

    return NextResponse.json({
      success: true,
      message: "File berhasil dihapus.",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Gagal menghapus file." },
      { status: 500 }
    );
  }
}
