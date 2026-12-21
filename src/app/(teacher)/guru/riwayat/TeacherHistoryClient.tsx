"use client";

import React, { useState, useTransition } from "react";
import { Download, Pencil, X } from "lucide-react";
import type { GradingMode, Group, MemorizationLog } from "@/types";
import { saveTeacherLogAction } from "@/app/(teacher)/guru/actions";
import { QURAN_SURAHS } from "@/lib/quran-data";
import {
  ATTENDANCE_LABEL,
  formatScore,
  formatShortDateId,
  LOG_TYPE_LABEL,
  PUNCTUALITY_LABEL,
} from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  inputClassName,
  labelClassName,
} from "@/components/ui";

export function TeacherHistoryClient({
  logs,
  groups,
  gradingMode,
}: {
  logs: MemorizationLog[];
  groups: Pick<Group, "id" | "name">[];
  gradingMode: GradingMode;
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [editing, setEditing] = useState<MemorizationLog | null>(null);

  // Filter ekspor kelompok sendiri
  const [exportGroupId, setExportGroupId] = useState(groups[0]?.id ?? "");
  const [exportMonth, setExportMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    const numOrNull = (v: FormDataEntryValue | null) => {
      const s = String(v ?? "").trim();
      return s === "" ? null : Number(s);
    };
    const logTypeRaw = String(fd.get("log_type") || "");

    startTransition(async () => {
      const res = await saveTeacherLogAction({
        id: editing.id,
        student_id: editing.student_id,
        log_date: String(fd.get("log_date")),
        attendance_status: fd.get("attendance_status") as
          | "hadir"
          | "izin"
          | "sakit"
          | "alpa",
        punctuality_status: fd.get("punctuality_status") as
          | "tepat_waktu"
          | "terlambat"
          | "tidak_setor"
          | "uzur",
        log_type:
          logTypeRaw === "ziyadah" || logTypeRaw === "murojaah"
            ? logTypeRaw
            : null,
        juz: numOrNull(fd.get("juz")),
        surah: String(fd.get("surah") || "").trim() || null,
        ayah_start: numOrNull(fd.get("ayah_start")),
        ayah_end: numOrNull(fd.get("ayah_end")),
        target_met: fd.get("target_met") === "on",
        score_fluency: numOrNull(fd.get("score_fluency")),
        score_tajwid: numOrNull(fd.get("score_tajwid")),
        score_makhroj: numOrNull(fd.get("score_makhroj")),
        notes: String(fd.get("notes") || "").trim() || null,
      });

      setFeedback({
        type: res.success ? "success" : "error",
        message: res.message,
      });
      if (res.success) setEditing(null);
    });
  }

  return (
    <div className="space-y-5">
      {feedback ? <Alert type={feedback.type} message={feedback.message} /> : null}

      {/* Ekspor Rekap Kelompok Sendiri */}
      <Card>
        <h3 id="ekspor" className="text-base font-bold text-slate-900 mb-3">
          Ekspor Rekap Kelompok Saya
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <div>
            <label className={labelClassName}>Kelas / Kelompok</label>
            <select
              value={exportGroupId}
              onChange={(e) => setExportGroupId(e.target.value)}
              className={inputClassName}
            >
              <option value="">Semua Kelompok Saya</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClassName}>Periode Bulan</label>
            <input
              type="month"
              value={exportMonth}
              onChange={(e) => setExportMonth(e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/export/recap?format=xlsx&groupId=${encodeURIComponent(exportGroupId)}&month=${encodeURIComponent(exportMonth)}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Unduh Excel (.xlsx)
          </a>
          <a
            href={`/api/export/recap?format=pdf&groupId=${encodeURIComponent(exportGroupId)}&month=${encodeURIComponent(exportMonth)}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Unduh PDF
          </a>
        </div>
      </Card>

      {/* Modal / Panel Edit */}
      {editing ? (
        <Card className="border-emerald-300 bg-emerald-50/30">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900">
              Edit Setoran — {editing.student?.full_name}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-slate-200/70"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClassName}>Tanggal</label>
                <input
                  name="log_date"
                  type="date"
                  defaultValue={editing.log_date}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Kehadiran</label>
                <select
                  name="attendance_status"
                  defaultValue={editing.attendance_status}
                  className={inputClassName}
                >
                  <option value="hadir">Hadir</option>
                  <option value="izin">Izin</option>
                  <option value="sakit">Sakit</option>
                  <option value="alpa">Alpa</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Ketekunan</label>
                <select
                  name="punctuality_status"
                  defaultValue={editing.punctuality_status}
                  className={inputClassName}
                >
                  <option value="tepat_waktu">Tepat Waktu</option>
                  <option value="terlambat">Terlambat</option>
                  <option value="tidak_setor">Belum Setor</option>
                  <option value="uzur">Uzur</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Jenis</label>
                <select
                  name="log_type"
                  defaultValue={editing.log_type ?? ""}
                  className={inputClassName}
                >
                  <option value="">-- Kosong --</option>
                  <option value="ziyadah">Ziyadah</option>
                  <option value="murojaah">Muroja&apos;ah</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Juz</label>
                <input
                  name="juz"
                  type="number"
                  min={1}
                  max={30}
                  defaultValue={editing.juz ?? ""}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Surat</label>
                <select
                  name="surah"
                  defaultValue={editing.surah ?? ""}
                  className={inputClassName}
                >
                  <option value="">-- Pilih Surat --</option>
                  {QURAN_SURAHS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClassName}>Ayat Awal</label>
                <input
                  name="ayah_start"
                  type="number"
                  min={1}
                  defaultValue={editing.ayah_start ?? ""}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Ayat Akhir</label>
                <input
                  name="ayah_end"
                  type="number"
                  min={1}
                  defaultValue={editing.ayah_end ?? ""}
                  className={inputClassName}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={labelClassName}>Kelancaran</label>
                <input
                  name="score_fluency"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={editing.score_fluency ?? ""}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Tajwid</label>
                <input
                  name="score_tajwid"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={editing.score_tajwid ?? ""}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Makhroj</label>
                <input
                  name="score_makhroj"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={editing.score_makhroj ?? ""}
                  className={inputClassName}
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                name="target_met"
                defaultChecked={editing.target_met}
                className="h-5 w-5"
              />
              Target Tercapai
            </label>
            <div>
              <label className={labelClassName}>Catatan Evaluasi</label>
              <input
                name="notes"
                type="text"
                defaultValue={editing.notes ?? ""}
                className={inputClassName}
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Batal
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Daftar Riwayat */}
      {logs.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat setoran"
          description="Catat setoran melalui menu Input di navigasi bawah."
        />
      ) : (
        <div className="space-y-3">
          {logs.map((l) => (
            <Card key={l.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {l.student?.full_name ?? "-"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatShortDateId(l.log_date)} &middot;{" "}
                    {l.student?.group?.name ?? "-"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(l)}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Badge
                  variant={
                    l.attendance_status === "hadir"
                      ? "emerald"
                      : l.attendance_status === "alpa"
                        ? "red"
                        : "amber"
                  }
                >
                  {ATTENDANCE_LABEL[l.attendance_status]}
                </Badge>
                <Badge variant="neutral">
                  {PUNCTUALITY_LABEL[l.punctuality_status]}
                </Badge>
                {l.log_type ? (
                  <Badge variant="blue">{LOG_TYPE_LABEL[l.log_type]}</Badge>
                ) : null}
                {l.target_met ? <Badge variant="emerald">Tercapai</Badge> : null}
              </div>

              {l.surah ? (
                <p className="text-sm text-slate-800 font-medium">
                  Juz {l.juz} &middot; {l.surah}
                  {l.ayah_start
                    ? ` (Ayat ${l.ayah_start}–${l.ayah_end ?? l.ayah_start})`
                    : ""}
                </p>
              ) : null}

              {l.score_fluency !== null ||
              l.score_tajwid !== null ||
              l.score_makhroj !== null ? (
                <p className="text-xs text-slate-600">
                  Nilai — Kelancaran:{" "}
                  <strong>{formatScore(l.score_fluency, gradingMode)}</strong>,
                  Tajwid:{" "}
                  <strong>{formatScore(l.score_tajwid, gradingMode)}</strong>,
                  Makhroj:{" "}
                  <strong>{formatScore(l.score_makhroj, gradingMode)}</strong>
                </p>
              ) : null}

              {l.notes ? (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                  &ldquo;{l.notes}&rdquo;
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
