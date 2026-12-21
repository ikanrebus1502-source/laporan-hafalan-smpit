import React from "react";
import Link from "next/link";
import { Award, BookOpen, CalendarCheck, CheckCircle2 } from "lucide-react";
import { requireParent } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { MemorizationLog } from "@/types";
import { Badge, Card } from "@/components/ui";
import {
  formatScore,
  formatShortDateId,
  LOG_TYPE_LABEL,
} from "@/lib/utils";

export default async function ParentSummaryPage() {
  const { student, school } = await requireParent();
  const admin = createAdminSupabaseClient();

  const [{ data: logsData }, { count: publishedCertCount }] = await Promise.all(
    [
      admin
        .from("memorization_logs")
        .select("*")
        .eq("student_id", student.id)
        .order("log_date", { ascending: false }),
      admin
        .from("certificates")
        .select("id", { count: "exact", head: true })
        .eq("student_id", student.id)
        .eq("status", "published"),
    ]
  );

  const logs = (logsData ?? []) as MemorizationLog[];
  const totalMeetings = logs.length;
  const hadirCount = logs.filter((l) => l.attendance_status === "hadir").length;
  const attendancePct =
    totalMeetings > 0 ? Math.round((hadirCount / totalMeetings) * 100) : 0;

  const punctualCount = logs.filter(
    (l) => l.punctuality_status === "tepat_waktu"
  ).length;
  const punctualityPct =
    hadirCount > 0 ? Math.round((punctualCount / hadirCount) * 100) : 0;

  // Hitung jumlah surat & juz unik yang pernah disetorkan (target tercapai / hadir)
  const uniqueSurahs = new Set(
    logs.filter((l) => l.surah).map((l) => l.surah as string)
  );
  const uniqueJuz = new Set(
    logs.filter((l) => l.juz !== null).map((l) => l.juz as number)
  );

  const avg = (nums: number[]) =>
    nums.length > 0
      ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)
      : null;

  const avgFluency = avg(
    logs
      .map((l) => l.score_fluency)
      .filter((v): v is number => v !== null && v !== undefined)
  );
  const avgTajwid = avg(
    logs
      .map((l) => l.score_tajwid)
      .filter((v): v is number => v !== null && v !== undefined)
  );
  const avgMakhroj = avg(
    logs
      .map((l) => l.score_makhroj)
      .filter((v): v is number => v !== null && v !== undefined)
  );

  // Grafik progres sederhana 6 bulan terakhir (jumlah setoran target tercapai)
  const monthlyBuckets: { key: string; label: string; count: number; targetMet: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d);
    const monthLogs = logs.filter((l) => l.log_date.startsWith(key) && l.surah);
    monthlyBuckets.push({
      key,
      label,
      count: monthLogs.length,
      targetMet: monthLogs.filter((l) => l.target_met).length,
    });
  }
  const maxBucket = Math.max(1, ...monthlyBuckets.map((b) => b.count));

  const latestLogs = logs.filter((l) => l.surah).slice(0, 3);

  return (
    <div className="space-y-4">
      {/* Kartu Identitas Siswa */}
      <Card className="bg-gradient-to-br from-[#EEF2FF] to-white border-[#C7D2FE]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {student.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.photo_url}
                alt={student.full_name}
                className="h-14 w-14 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
              />
            ) : null}
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D267D]">
                Portal Orang Tua (Read-Only)
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900 truncate">
                {student.full_name}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                NIS: {student.nis} &middot; Kelas/Kelompok:{" "}
                <strong>{student.group?.name ?? "-"}</strong>
              </p>
              {student.group?.teacher?.name ? (
                <p className="text-xs text-slate-600">
                  Guru Tahfidz: {student.group.teacher.name}
                </p>
              ) : null}
            </div>
          </div>
          {(publishedCertCount ?? 0) > 0 ? (
            <Link
              href="/wali/sertifikat"
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-900 shrink-0"
            >
              <Award className="h-3.5 w-3.5" />
              {publishedCertCount} Sertifikat
            </Link>
          ) : null}
        </div>
      </Card>

      {/* 4 Kartu Statistik Inti (2 col mobile -> 4 col iPad/Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-3.5">
          <div className="flex items-center gap-2 text-emerald-700">
            <BookOpen className="h-4 w-4" />
            <span className="text-xs font-medium text-slate-600">
              Capaian Hafalan
            </span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {uniqueJuz.size} <span className="text-sm font-normal">Juz</span>
          </p>
          <p className="text-xs text-slate-500">{uniqueSurahs.size} surat disetorkan</p>
        </Card>

        <Card className="p-3.5">
          <div className="flex items-center gap-2 text-emerald-700">
            <CalendarCheck className="h-4 w-4" />
            <span className="text-xs font-medium text-slate-600">
              Kehadiran
            </span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {attendancePct}%
          </p>
          <p className="text-xs text-slate-500">
            {hadirCount} dari {totalMeetings} pertemuan
          </p>
        </Card>

        <Card className="p-3.5">
          <div className="flex items-center gap-2 text-amber-700">
            <CheckCircle2 className="h-4 w-4" />
            <span className="text-xs font-medium text-slate-600">
              Ketekunan Setor
            </span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {punctualityPct}%
          </p>
          <p className="text-xs text-slate-500">Tepat waktu saat hadir</p>
        </Card>

        <Card className="p-3.5">
          <p className="text-xs font-medium text-slate-600">Rata-Rata Nilai</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1 text-center">
            <div className="rounded-md bg-slate-50 py-1">
              <p className="text-[10px] text-slate-500">Lancar</p>
              <p className="text-sm font-bold text-emerald-800">
                {formatScore(avgFluency, school.grading_mode)}
              </p>
            </div>
            <div className="rounded-md bg-slate-50 py-1">
              <p className="text-[10px] text-slate-500">Tajwid</p>
              <p className="text-sm font-bold text-emerald-800">
                {formatScore(avgTajwid, school.grading_mode)}
              </p>
            </div>
            <div className="rounded-md bg-slate-50 py-1">
              <p className="text-[10px] text-slate-500">Makhroj</p>
              <p className="text-sm font-bold text-emerald-800">
                {formatScore(avgMakhroj, school.grading_mode)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Grafik & Setoran Terbaru berdampingan di iPad/Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Grafik Progres Sederhana 6 Bulan Terakhir */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Grafik Aktivitas Setoran (6 Bulan Terakhir)
            </h3>
            <p className="text-xs text-slate-500">
              Jumlah setoran hafalan per bulan
            </p>
          </div>
        </div>
        <div className="grid grid-cols-6 gap-2 items-end h-32 pt-4">
          {monthlyBuckets.map((b) => {
            const heightPct = Math.max(8, Math.round((b.count / maxBucket) * 100));
            return (
              <div key={b.key} className="flex flex-col items-center h-full justify-end">
                <span className="text-xs font-semibold text-slate-700 mb-1">
                  {b.count}
                </span>
                <div className="w-full max-w-[36px] bg-[#EEF2FF] rounded-t-md h-20 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-[#1D267D] rounded-t-md transition-all"
                    style={{ height: `${b.count === 0 ? 4 : heightPct}%` }}
                  />
                </div>
                <span className="mt-1.5 text-xs text-slate-500">{b.label}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Setoran Terbaru */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Setoran &amp; Catatan Terbaru
          </h3>
          <Link
            href="/wali/riwayat"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Semua riwayat
          </Link>
        </div>
        {latestLogs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            Belum ada catatan setoran hafalan.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {latestLogs.map((l) => (
              <div key={l.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Juz {l.juz} &middot; {l.surah}
                    {l.ayah_start
                      ? ` (${l.ayah_start}–${l.ayah_end ?? l.ayah_start})`
                      : ""}
                  </p>
                  {l.log_type ? (
                    <Badge variant="blue">{LOG_TYPE_LABEL[l.log_type]}</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-slate-500">
                  {formatShortDateId(l.log_date)} &middot; Nilai:{" "}
                  {formatScore(l.score_fluency, school.grading_mode)} /{" "}
                  {formatScore(l.score_tajwid, school.grading_mode)} /{" "}
                  {formatScore(l.score_makhroj, school.grading_mode)}
                </p>
                {l.notes ? (
                  <p className="text-xs text-slate-700 bg-slate-50 rounded-lg p-2 border border-slate-100">
                    Catatan Guru: &ldquo;{l.notes}&rdquo;
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
      </div>
    </div>
  );
}
