"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type {
  AttendanceStatus,
  GradingMode,
  LogType,
  PunctualityStatus,
} from "@/types";
import { saveTeacherLogAction } from "@/app/(teacher)/guru/actions";
import { QURAN_SURAHS } from "@/lib/quran-data";
import {
  cn,
  getTodayIso,
  predicateToNumeric,
} from "@/lib/utils";
import {
  Alert,
  Button,
  Card,
  inputClassName,
  labelClassName,
} from "@/components/ui";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";

interface StudentOption {
  id: string;
  nis: string;
  full_name: string;
  group_name: string;
}

export function InputSetoranForm({
  students,
  gradingMode,
  initialStudentId,
}: {
  students: StudentOption[];
  gradingMode: GradingMode;
  initialStudentId?: string;
}) {
  const { startProgress, doneProgress, showToast } = useUiFeedback();
  const [saving, setSaving] = useState(false);

  const [studentId, setStudentId] = useState(
    initialStudentId && students.some((s) => s.id === initialStudentId)
      ? initialStudentId
      : (students[0]?.id ?? "")
  );
  const [logDate, setLogDate] = useState(getTodayIso());
  const [attendance, setAttendance] = useState<AttendanceStatus>("hadir");
  const [punctuality, setPunctuality] =
    useState<PunctualityStatus>("tepat_waktu");
  const [logType, setLogType] = useState<LogType>("ziyadah");
  const [juz, setJuz] = useState("30");
  const [surah, setSurah] = useState("An-Naba'");
  const [ayahStart, setAyahStart] = useState("1");
  const [ayahEnd, setAyahEnd] = useState("10");
  const [targetMet, setTargetMet] = useState(true);

  const [scoreFluency, setScoreFluency] = useState(
    gradingMode === "predicate" ? "A" : "85"
  );
  const [scoreTajwid, setScoreTajwid] = useState(
    gradingMode === "predicate" ? "A" : "85"
  );
  const [scoreMakhroj, setScoreMakhroj] = useState(
    gradingMode === "predicate" ? "A" : "85"
  );
  const [notes, setNotes] = useState("");

  const isAbsent = attendance !== "hadir";
  const skipMemorization =
    isAbsent || punctuality === "tidak_setor" || punctuality === "uzur";

  function parseScoreInput(val: string): number | null {
    if (!val.trim()) return null;
    if (gradingMode === "predicate") {
      return predicateToNumeric(val);
    }
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  }

  function handleAttendanceChange(next: AttendanceStatus) {
    setAttendance(next);
    if (next !== "hadir") {
      setPunctuality("uzur");
    } else if (punctuality === "uzur") {
      setPunctuality("tepat_waktu");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    startProgress();

    try {
      const res = await saveTeacherLogAction({
        student_id: studentId,
        log_date: logDate,
        attendance_status: attendance,
        punctuality_status: punctuality,
        log_type: skipMemorization ? null : logType,
        juz: skipMemorization ? null : Number(juz),
        surah: skipMemorization ? null : surah,
        ayah_start:
          skipMemorization || !ayahStart ? null : Number(ayahStart),
        ayah_end: skipMemorization || !ayahEnd ? null : Number(ayahEnd),
        target_met: skipMemorization ? false : targetMet,
        score_fluency: skipMemorization ? null : parseScoreInput(scoreFluency),
        score_tajwid: skipMemorization ? null : parseScoreInput(scoreTajwid),
        score_makhroj: skipMemorization ? null : parseScoreInput(scoreMakhroj),
        notes: notes.trim() || null,
      });

      showToast(res.success ? "success" : "error", res.message);

      if (res.success) {
        setNotes("");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      showToast("error", "Gagal menyimpan setoran & absensi.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  const attendanceOptions: { value: AttendanceStatus; label: string }[] = [
    { value: "hadir", label: "Hadir" },
    { value: "izin", label: "Izin" },
    { value: "sakit", label: "Sakit" },
    { value: "alpa", label: "Alpa" },
  ];

  const punctualityOptions: { value: PunctualityStatus; label: string }[] = [
    { value: "tepat_waktu", label: "Tepat Waktu" },
    { value: "terlambat", label: "Terlambat" },
    { value: "tidak_setor", label: "Belum Setor" },
    { value: "uzur", label: "Uzur" },
  ];

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Siswa & Tanggal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="log-student" className={labelClassName}>
              Pilih Siswa
            </label>
            <select
              id="log-student"
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className={inputClassName}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} — {s.group_name} ({s.nis})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="log-date" className={labelClassName}>
              Tanggal Pertemuan
            </label>
            <input
              id="log-date"
              type="date"
              required
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>

        {/* Kehadiran (tombol sentuh cepat >= 44px) */}
        <div>
          <span className={labelClassName}>Kehadiran Pertemuan</span>
          <div className="grid grid-cols-4 gap-2">
            {attendanceOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleAttendanceChange(opt.value)}
                className={cn(
                  "min-h-[44px] rounded-lg border text-sm font-semibold transition-colors cursor-pointer",
                  attendance === opt.value
                    ? opt.value === "alpa"
                      ? "bg-red-600 border-red-600 text-white"
                      : "bg-emerald-700 border-emerald-700 text-white"
                    : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ketekunan Setor */}
        <div>
          <span className={labelClassName}>Ketekunan Setor</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {punctualityOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPunctuality(opt.value)}
                className={cn(
                  "min-h-[44px] rounded-lg border px-2 text-sm font-medium transition-colors cursor-pointer",
                  punctuality === opt.value
                    ? "bg-emerald-50 border-emerald-700 text-emerald-900 font-semibold"
                    : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bagian Setoran & Nilai (Opsional jika Izin/Sakit/Alpa/Belum Setor) */}
        {skipMemorization ? (
          <Alert
            type="info"
            message="Karena status bukan setor aktif, kolom capaian hafalan dan nilai bersifat opsional dan dapat langsung disimpan."
          />
        ) : (
          <div className="space-y-4 pt-2 border-t border-slate-100">
            {/* Jenis Setoran */}
            <div>
              <span className={labelClassName}>Jenis Setoran</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "ziyadah", label: "Ziyadah (Hafalan Baru)" },
                    { value: "murojaah", label: "Muroja'ah (Mengulang)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setLogType(opt.value)}
                    className={cn(
                      "min-h-[44px] rounded-lg border text-sm font-semibold transition-colors cursor-pointer",
                      logType === opt.value
                        ? "bg-emerald-700 border-emerald-700 text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Juz, Surat, Ayat */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="log-juz" className={labelClassName}>
                  Juz
                </label>
                <select
                  id="log-juz"
                  value={juz}
                  onChange={(e) => setJuz(e.target.value)}
                  className={inputClassName}
                >
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      Juz {n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-1 sm:col-span-3">
                <label htmlFor="log-surah" className={labelClassName}>
                  Nama Surat
                </label>
                <select
                  id="log-surah"
                  value={surah}
                  onChange={(e) => setSurah(e.target.value)}
                  className={inputClassName}
                >
                  {QURAN_SURAHS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="log-a1" className={labelClassName}>
                  Ayat Awal
                </label>
                <input
                  id="log-a1"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={ayahStart}
                  onChange={(e) => setAyahStart(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label htmlFor="log-a2" className={labelClassName}>
                  Ayat Akhir
                </label>
                <input
                  id="log-a2"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={ayahEnd}
                  onChange={(e) => setAyahEnd(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div className="col-span-2 flex items-end pb-1">
                <button
                  type="button"
                  onClick={() => setTargetMet(!targetMet)}
                  className={cn(
                    "w-full min-h-[44px] rounded-lg border px-3 text-sm font-semibold transition-colors cursor-pointer",
                    targetMet
                      ? "bg-emerald-50 border-emerald-600 text-emerald-800"
                      : "bg-amber-50 border-amber-500 text-amber-900"
                  )}
                >
                  Target: {targetMet ? "Tercapai" : "Belum Tercapai"}
                </button>
              </div>
            </div>

            {/* Nilai Kelancaran, Tajwid, Makhroj */}
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  {
                    id: "sc-f",
                    label: "Kelancaran",
                    val: scoreFluency,
                    set: setScoreFluency,
                  },
                  {
                    id: "sc-t",
                    label: "Tajwid",
                    val: scoreTajwid,
                    set: setScoreTajwid,
                  },
                  {
                    id: "sc-m",
                    label: "Makhroj",
                    val: scoreMakhroj,
                    set: setScoreMakhroj,
                  },
                ] as const
              ).map((item) => (
                <div key={item.id}>
                  <label htmlFor={item.id} className={labelClassName}>
                    {item.label}
                  </label>
                  {gradingMode === "predicate" ? (
                    <select
                      id={item.id}
                      value={item.val}
                      onChange={(e) => item.set(e.target.value)}
                      className={inputClassName}
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  ) : (
                    <input
                      id={item.id}
                      type="number"
                      min={0}
                      max={100}
                      inputMode="numeric"
                      value={item.val}
                      onChange={(e) => item.set(e.target.value)}
                      className={inputClassName}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Catatan Evaluasi */}
        <div>
          <label htmlFor="log-notes" className={labelClassName}>
            Catatan Evaluasi untuk Orang Tua (opsional)
          </label>
          <textarea
            id="log-notes"
            rows={2}
            placeholder="Contoh: Bacaan lancar, perhatikan mad thabi'i di ayat 5."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={`${inputClassName} min-h-[76px]`}
          />
        </div>

        <Button type="submit" disabled={saving} size="lg" className="w-full">
          {saving ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-5 w-5" />
          )}
          {saving ? "Menyimpan..." : "Simpan Setoran & Absensi"}
        </Button>
      </form>
    </Card>
  );
}
