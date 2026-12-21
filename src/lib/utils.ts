import type {
  AttendanceStatus,
  CertificateStatus,
  GradingMode,
  LogType,
  PunctualityStatus,
} from "@/types";

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function scoreToPredicate(score: number | null | undefined): string {
  if (score === null || score === undefined) return "-";
  if (score >= 90) return "A (Mumtaz)";
  if (score >= 80) return "B (Jayyid Jiddan)";
  if (score >= 70) return "C (Jayyid)";
  return "D (Perlu Bimbingan)";
}

export function predicateToNumeric(predicate: string): number {
  switch (predicate.toUpperCase()) {
    case "A":
      return 95;
    case "B":
      return 85;
    case "C":
      return 75;
    case "D":
      return 65;
    default:
      return 0;
  }
}

export function numericToPredicateLetter(score: number | null | undefined): string {
  if (score === null || score === undefined) return "";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  return "D";
}

export function formatScore(score: number | null | undefined, mode: GradingMode): string {
  if (score === null || score === undefined) return "-";
  if (mode === "predicate") {
    return numericToPredicateLetter(score);
  }
  return String(Math.round(score));
}

export function formatDateId(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatShortDateId(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpa: "Alpa",
};

export const PUNCTUALITY_LABEL: Record<PunctualityStatus, string> = {
  tepat_waktu: "Tepat Waktu",
  terlambat: "Terlambat",
  tidak_setor: "Belum Setor",
  uzur: "Uzur",
};

export const LOG_TYPE_LABEL: Record<LogType, string> = {
  ziyadah: "Ziyadah",
  murojaah: "Muroja'ah",
};

export const CERT_STATUS_LABEL: Record<CertificateStatus, string> = {
  draft: "Draft",
  pending: "Menunggu Persetujuan",
  published: "Terbit",
};
