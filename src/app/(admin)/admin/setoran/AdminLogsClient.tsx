"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2, X } from "lucide-react";
import type { GradingMode, Group, MemorizationLog } from "@/types";
import {
  adminDeleteLogAction,
  adminUpdateLogAction,
} from "@/app/(admin)/admin/actions";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  inputClassName,
  labelClassName,
} from "@/components/ui";
import {
  ATTENDANCE_LABEL,
  formatScore,
  formatShortDateId,
  LOG_TYPE_LABEL,
  PUNCTUALITY_LABEL,
} from "@/lib/utils";
import { QURAN_SURAHS } from "@/lib/quran-data";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";

export function AdminLogsClient({
  logs: initialLogs,
  groups,
  gradingMode,
}: {
  logs: MemorizationLog[];
  groups: Pick<Group, "id" | "name">[];
  gradingMode: GradingMode;
}) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();
  const [logs, setLogs] = useState<MemorizationLog[]>(initialLogs);
  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterGroup, setFilterGroup] = useState("");
  const [editing, setEditing] = useState<MemorizationLog | null>(null);

  const filteredLogs = useMemo(() => {
    if (!filterGroup) return logs;
    return logs.filter((l) => l.student?.group_id === filterGroup);
  }, [logs, filterGroup]);

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    const attendance = fd.get("attendance_status") as
      | "hadir"
      | "izin"
      | "sakit"
      | "alpa";
    const punctuality = fd.get("punctuality_status") as
      | "tepat_waktu"
      | "terlambat"
      | "tidak_setor"
      | "uzur";
    const logTypeRaw = String(fd.get("log_type") || "");
    const numOrNull = (v: FormDataEntryValue | null) => {
      const s = String(v ?? "").trim();
      return s === "" ? null : Number(s);
    };

    const payload = {
      id: editing.id,
      student_id: editing.student_id,
      log_date: String(fd.get("log_date")),
      attendance_status: attendance,
      punctuality_status: punctuality,
      log_type:
        logTypeRaw === "ziyadah" || logTypeRaw === "murojaah"
          ? (logTypeRaw as "ziyadah" | "murojaah")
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
    };

    setSaving(true);
    startProgress();
    const prev = logs;
    setLogs((curr) =>
      curr.map((l) => (l.id === editing.id ? { ...l, ...payload } : l))
    );

    try {
      const res = await adminUpdateLogAction(payload);
      if (!res.success) {
        setLogs(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        setEditing(null);
        router.refresh();
      }
    } catch {
      setLogs(prev);
      showToast("error", "Gagal menyimpan koreksi setoran.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Hapus catatan setoran/absensi ini?")) return;
    setDeletingId(id);
    startProgress();
    const prev = logs;
    setLogs((curr) => curr.filter((l) => l.id !== id));

    try {
      const res = await adminDeleteLogAction(id);
      if (!res.success) {
        setLogs(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        router.refresh();
      }
    } catch {
      setLogs(prev);
      showToast("error", "Gagal menghapus catatan setoran.");
    } finally {
      setDeletingId(null);
      doneProgress();
    }
  }

  return (
    <div className="space-y-4">

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <select
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value)}
          className={`${inputClassName} sm:w-64`}
        >
          <option value="">Semua Kelas / Kelompok</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500">
          Menampilkan {filteredLogs.length} catatan terbaru
        </p>
      </div>

      {editing ? (
        <Card className="border-[#C7D2FE] bg-[#F8FAFF] animate-modal-enter">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Koreksi Setoran — {editing.student?.full_name}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-slate-200/70"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form
            onSubmit={handleSaveEdit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <div>
              <label className={labelClassName}>Tanggal</label>
              <input
                name="log_date"
                type="date"
                required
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
              <label className={labelClassName}>Ketekunan Setor</label>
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
              <label className={labelClassName}>Jenis Setoran</label>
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
              <label className={labelClassName}>Juz (1–30)</label>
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
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  name="target_met"
                  defaultChecked={editing.target_met}
                  className="h-5 w-5 rounded border-slate-300 text-emerald-700"
                />
                Target Tercapai
              </label>
            </div>
            <div>
              <label className={labelClassName}>Nilai Kelancaran (0–100)</label>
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
              <label className={labelClassName}>Nilai Tajwid (0–100)</label>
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
              <label className={labelClassName}>Nilai Makhroj (0–100)</label>
              <input
                name="score_makhroj"
                type="number"
                min={0}
                max={100}
                defaultValue={editing.score_makhroj ?? ""}
                className={inputClassName}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelClassName}>Catatan Evaluasi</label>
              <input
                name="notes"
                type="text"
                defaultValue={editing.notes ?? ""}
                className={inputClassName}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? "Menyimpan..." : "Simpan Koreksi"}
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

      {filteredLogs.length === 0 ? (
        <EmptyState
          title="Belum ada catatan setoran"
          description="Catatan setoran dan absensi yang diinput Guru Tahfidz akan tampil di sini."
        />
      ) : (
        <>
          {/* Mobile Auto-Card View (< 768px) */}
          <div className="md:hidden space-y-3">
            {filteredLogs.map((l) => (
              <Card key={l.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {l.student?.full_name ?? "-"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatShortDateId(l.log_date)} &middot;{" "}
                      {l.student?.group?.name ?? "-"}
                    </p>
                  </div>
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
                </div>
                {l.surah ? (
                  <p className="text-sm font-medium text-slate-800">
                    {l.log_type ? `${LOG_TYPE_LABEL[l.log_type]} · ` : ""}Juz{" "}
                    {l.juz} {l.surah}
                    {l.ayah_start
                      ? ` (${l.ayah_start}–${l.ayah_end ?? l.ayah_start})`
                      : ""}
                  </p>
                ) : null}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(l)}
                  >
                    <Pencil className="h-4 w-4" />
                    Koreksi
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={deletingId === l.id}
                    onClick={() => handleDelete(l.id)}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    {deletingId === l.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    {deletingId === l.id ? "Menghapus..." : "Hapus"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          {/* iPad & Desktop Table View (>= 768px) */}
          <Card className="hidden md:block p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFF] border-b border-[#E4EAF6] text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Tanggal</th>
                    <th className="px-4 py-3 font-semibold">
                      Siswa &amp; Kelas
                    </th>
                    <th className="px-4 py-3 font-semibold">Absensi</th>
                    <th className="px-4 py-3 font-semibold">Hafalan</th>
                    <th className="px-4 py-3 font-semibold">Nilai (K/T/M)</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((l) => (
                    <tr
                      key={l.id}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatShortDateId(l.log_date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {l.student?.full_name ?? "-"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {l.student?.group?.name ?? "-"} &middot; Guru:{" "}
                          {l.teacher?.name ?? "-"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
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
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {l.surah ? (
                          <div>
                            <span className="font-medium">
                              {l.log_type ? LOG_TYPE_LABEL[l.log_type] : ""} Juz{" "}
                              {l.juz} — {l.surah}
                            </span>
                            {l.ayah_start ? (
                              <span className="text-xs text-slate-500">
                                {" "}
                                (Ayat {l.ayah_start}–{l.ayah_end ?? l.ayah_start})
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                        {l.score_fluency !== null ||
                        l.score_tajwid !== null ||
                        l.score_makhroj !== null
                          ? `${formatScore(l.score_fluency, gradingMode)} / ${formatScore(l.score_tajwid, gradingMode)} / ${formatScore(l.score_makhroj, gradingMode)}`
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditing(l)}
                            aria-label="Koreksi setoran"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={deletingId === l.id}
                            onClick={() => handleDelete(l.id)}
                            aria-label="Hapus setoran"
                          >
                            {deletingId === l.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-red-600" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
