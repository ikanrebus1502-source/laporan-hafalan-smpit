"use client";

import React, { startTransition, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CheckCheck, Loader2, Save } from "lucide-react";
import type { AttendanceStatus } from "@/types";
import { saveBatchAttendanceAction } from "@/app/(teacher)/guru/actions";
import { Badge, Button, Card, inputClassName, labelClassName } from "@/components/ui";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";
import { cn, getTodayIso } from "@/lib/utils";

interface AttendanceStudent {
  id: string;
  nis: string;
  full_name: string;
  group_id: string;
  group_name: string;
}

interface ExistingAttendanceLog {
  id: string;
  student_id: string;
  log_date: string;
  attendance_status: AttendanceStatus;
  notes: string | null;
}

const STATUS_OPTIONS: {
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: "hadir",
    label: "Hadir",
    activeClass: "bg-emerald-600 border-emerald-600 text-white",
  },
  {
    value: "izin",
    label: "Izin",
    activeClass: "bg-amber-500 border-amber-500 text-white",
  },
  {
    value: "sakit",
    label: "Sakit",
    activeClass: "bg-sky-600 border-sky-600 text-white",
  },
  {
    value: "alpa",
    label: "Alpa",
    activeClass: "bg-red-600 border-red-600 text-white",
  },
];

export function TeacherAttendanceClient({
  groups,
  students,
  existingLogs,
}: {
  groups: { id: string; name: string }[];
  students: AttendanceStudent[];
  existingLogs: ExistingAttendanceLog[];
}) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();

  const [logDate, setLogDate] = useState(getTodayIso());
  const [selectedGroupId, setSelectedGroupId] = useState(
    groups.length === 1 ? groups[0].id : ""
  );
  const [saving, setSaving] = useState(false);

  const visibleStudents = useMemo(() => {
    if (!selectedGroupId) return students;
    return students.filter((s) => s.group_id === selectedGroupId);
  }, [students, selectedGroupId]);

  // Pre-isi status absensi dari database jika tanggal yang dipilih sudah pernah diabsen
  const savedForDateMap = useMemo(() => {
    const map = new Map<string, ExistingAttendanceLog>();
    for (const log of existingLogs) {
      if (log.log_date === logDate && !map.has(log.student_id)) {
        map.set(log.student_id, log);
      }
    }
    return map;
  }, [existingLogs, logDate]);

  const [overrides, setOverrides] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >({});

  function getStudentStatus(studentId: string): AttendanceStatus {
    const key = `${logDate}:${studentId}`;
    if (overrides[key]) return overrides[key].status;
    return savedForDateMap.get(studentId)?.attendance_status ?? "hadir";
  }

  function getStudentNotes(studentId: string): string {
    const key = `${logDate}:${studentId}`;
    if (overrides[key]) return overrides[key].notes;
    return savedForDateMap.get(studentId)?.notes ?? "";
  }

  function setStudentStatus(studentId: string, status: AttendanceStatus) {
    const key = `${logDate}:${studentId}`;
    setOverrides((curr) => ({
      ...curr,
      [key]: { status, notes: getStudentNotes(studentId) },
    }));
  }

  function setStudentNotes(studentId: string, notes: string) {
    const key = `${logDate}:${studentId}`;
    setOverrides((curr) => ({
      ...curr,
      [key]: { status: getStudentStatus(studentId), notes },
    }));
  }

  function markAllPresent() {
    setOverrides((curr) => {
      const next = { ...curr };
      for (const s of visibleStudents) {
        const key = `${logDate}:${s.id}`;
        next[key] = { status: "hadir", notes: getStudentNotes(s.id) };
      }
      return next;
    });
  }

  const summary = useMemo(() => {
    const counts = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    for (const s of visibleStudents) {
      const key = `${logDate}:${s.id}`;
      const st =
        overrides[key]?.status ??
        savedForDateMap.get(s.id)?.attendance_status ??
        "hadir";
      counts[st]++;
    }
    return counts;
  }, [visibleStudents, overrides, savedForDateMap, logDate]);

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (visibleStudents.length === 0) return;

    setSaving(true);
    startProgress();

    try {
      const res = await saveBatchAttendanceAction({
        log_date: logDate,
        entries: visibleStudents.map((s) => ({
          student_id: s.id,
          attendance_status: getStudentStatus(s.id),
          notes: getStudentNotes(s.id) || null,
        })),
      });

      showToast(res.success ? "success" : "error", res.message);
      if (res.success) {
        startTransition(() => {
          router.refresh();
        });
      }
    } catch {
      showToast("error", "Gagal menyimpan absensi kelas.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  return (
    <form onSubmit={handleSaveAll} className="space-y-4">
      {/* Filter Tanggal & Kelompok */}
      <Card className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="att-date" className={labelClassName}>
              Tanggal Pertemuan
            </label>
            <input
              id="att-date"
              type="date"
              required
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className={inputClassName}
            />
          </div>
          {groups.length > 1 ? (
            <div>
              <label htmlFor="att-group" className={labelClassName}>
                Pilih Kelompok
              </label>
              <select
                id="att-group"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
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
          ) : (
            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                onClick={markAllPresent}
                className="w-full"
              >
                <CheckCheck className="h-4 w-4 text-emerald-700" />
                Tandai Semua Hadir
              </Button>
            </div>
          )}
        </div>

        {/* Ringkasan Cepat */}
        <div className="grid grid-cols-4 gap-2 pt-1">
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5 text-center">
            <p className="text-[11px] font-semibold text-emerald-700">Hadir</p>
            <p className="text-lg font-extrabold text-emerald-800">
              {summary.hadir}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-100 p-2.5 text-center">
            <p className="text-[11px] font-semibold text-amber-700">Izin</p>
            <p className="text-lg font-extrabold text-amber-800">
              {summary.izin}
            </p>
          </div>
          <div className="rounded-xl bg-sky-50 border border-sky-100 p-2.5 text-center">
            <p className="text-[11px] font-semibold text-sky-700">Sakit</p>
            <p className="text-lg font-extrabold text-sky-800">
              {summary.sakit}
            </p>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-100 p-2.5 text-center">
            <p className="text-[11px] font-semibold text-red-700">Alpa</p>
            <p className="text-lg font-extrabold text-red-700">
              {summary.alpa}
            </p>
          </div>
        </div>
      </Card>

      {/* Daftar Siswa untuk Absen Cepat */}
      <div className="space-y-3">
        {visibleStudents.map((s, idx) => {
          const currentStatus = getStudentStatus(s.id);
          const alreadySaved = savedForDateMap.has(s.id);
          return (
            <Card key={s.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {idx + 1}. {s.full_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    NIS: {s.nis} &middot; {s.group_name}
                  </p>
                </div>
                {alreadySaved ? (
                  <Badge variant="emerald">Tercatat</Badge>
                ) : (
                  <Badge variant="neutral">Baru</Badge>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStudentStatus(s.id, opt.value)}
                    className={cn(
                      "min-h-[42px] rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                      currentStatus === opt.value
                        ? opt.activeClass
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {currentStatus !== "hadir" ? (
                <input
                  type="text"
                  placeholder="Keterangan izin/sakit (opsional)..."
                  value={getStudentNotes(s.id)}
                  onChange={(e) => setStudentNotes(s.id, e.target.value)}
                  className={`${inputClassName} text-xs min-h-[40px]`}
                />
              ) : null}
            </Card>
          );
        })}
      </div>

      {/* Tombol Simpan Massal */}
      <div className="sticky bottom-20 lg:bottom-4 z-20">
        <Button
          type="submit"
          disabled={saving}
          size="lg"
          className="w-full shadow-[0_10px_28px_rgba(29,38,125,0.28)]"
        >
          {saving ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Save className="h-5 w-5" />
          )}
          {saving
            ? "Menyimpan Absensi..."
            : `Simpan Absensi (${visibleStudents.length} Siswa)`}
        </Button>
      </div>

      <p className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
        <CalendarCheck className="h-3.5 w-3.5 text-[#1D267D]" />
        Absensi langsung tampil di Portal Orang Tua (menu Absensi).
      </p>
    </form>
  );
}
