"use client";

import React, { useRef, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import {
  compressImageInBrowser,
  formatFileSize,
  type UploadCategory,
} from "@/lib/drive-upload-client";
import { cn } from "@/lib/utils";

export interface FileUploadValue {
  url: string | null;
  fileId: string | null;
}

interface FileUploadFieldProps {
  label: string;
  helperText?: string;
  category: UploadCategory;
  kind?: "image" | "document";
  preserveTransparency?: boolean;
  value: FileUploadValue;
  onChange: (next: FileUploadValue) => void;
  previewShape?: "square" | "circle" | "wide";
}

export function FileUploadField({
  label,
  helperText,
  category,
  kind = "image",
  preserveTransparency = false,
  value,
  onChange,
  previewShape = "square",
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accept =
    kind === "image"
      ? "image/png,image/jpeg,image/webp"
      : "application/pdf,.pdf";

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setError(null);
    setStatusText(null);
    setUploading(true);

    try {
      let fileToSend = rawFile;
      let sizeNote = formatFileSize(rawFile.size);

      if (kind === "image") {
        const compressed = await compressImageInBrowser(rawFile, {
          maxWidth:
            category === "student_photo" || category === "teacher_avatar"
              ? 600
              : 1280,
          quality: 0.8,
          preserveTransparency,
        });
        fileToSend = compressed.file;
        if (compressed.compressedBytes < compressed.originalBytes) {
          sizeNote = `${formatFileSize(compressed.originalBytes)} → ${formatFileSize(compressed.compressedBytes)}`;
        }
      }

      const fd = new FormData();
      fd.append("file", fileToSend);
      fd.append("category", category);
      if (value.fileId) {
        fd.append("oldFileId", value.fileId);
      }

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });

      const json = (await res.json()) as {
        success: boolean;
        message: string;
        data?: { fileId: string; url: string; storage: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setError(json.message || "Gagal mengunggah file.");
        return;
      }

      onChange({ url: json.data.url, fileId: json.data.fileId });
      setStatusText(
        json.data.storage === "google_drive"
          ? `Tersimpan di Google Drive (${sizeNote})`
          : `Terunggah (${sizeNote})`
      );
    } catch {
      setError("Terjadi kesalahan jaringan saat mengunggah file.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleRemove() {
    setError(null);
    setStatusText(null);
    setDeleting(true);
    try {
      if (value.fileId) {
        await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId: value.fileId }),
        });
      }
      onChange({ url: null, fileId: null });
      setStatusText("File dihapus.");
    } catch {
      setError("Gagal menghapus file.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-slate-700">{label}</p>
      {helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCE3F2] bg-[#F8FAFF] p-3">
        {/* Pratinjau */}
        {value.url ? (
          kind === "image" ? (
            <div
              className={cn(
                "shrink-0 bg-white border border-[#E4EAF6] overflow-hidden flex items-center justify-center p-1",
                previewShape === "circle" && "h-16 w-16 rounded-full",
                previewShape === "square" && "h-16 w-16 rounded-xl",
                previewShape === "wide" && "h-16 w-28 rounded-xl"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value.url}
                alt={label}
                className={cn(
                  "h-full w-full object-contain",
                  previewShape === "circle" && "object-cover rounded-full"
                )}
              />
            </div>
          ) : (
            <a
              href={value.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#DCE3F2] px-3 py-2 text-xs font-semibold text-[#1D267D] hover:bg-[#EEF2FF]"
            >
              <FileText className="h-4 w-4 shrink-0" />
              Lihat Dokumen PDF
            </a>
          )
        ) : (
          <div
            className={cn(
              "shrink-0 bg-white border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400",
              previewShape === "circle" && "h-14 w-14 rounded-full",
              previewShape === "square" && "h-14 w-14 rounded-xl",
              previewShape === "wide" && "h-14 w-24 rounded-xl"
            )}
          >
            {kind === "image" ? "Kosong" : "PDF"}
          </div>
        )}

        {/* Tombol Choose File & Hapus */}
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[180px]">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            disabled={uploading || deleting}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading || deleting}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1D267D] px-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#151C5E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengunggah...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                {value.url ? "Ganti File" : "Choose File"}
              </>
            )}
          </button>

          {value.url ? (
            <button
              type="button"
              disabled={uploading || deleting}
              onClick={handleRemove}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Menghapus..." : "Hapus"}
            </button>
          ) : null}
        </div>
      </div>

      {statusText ? (
        <p className="text-xs font-medium text-emerald-700">{statusText}</p>
      ) : null}
      {error ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
