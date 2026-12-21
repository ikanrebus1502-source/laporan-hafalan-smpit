import React from "react";
import Link from "next/link";
import {
  Award,
  ClipboardList,
  FileSpreadsheet,
  PlusCircle,
  Users,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui";
import { formatShortDateId, ATTENDANCE_LABEL } from "@/lib/utils";
import type { AttendanceStatus } from "@/types";

export default async function TeacherHomePage() {
  const teacher = await requireTeacher();
  const admin = createAdminSupabaseClient();

  const { data: groups } = await admin
    .from("groups")
    .select("id, name, academic_year")
    .eq("teacher_id", teacher.id)
    .order("name", { ascending: true });

  const groupIds = (groups ?? []).map((g) => g.id as string);

  let studentCount = 0;
  let logsThisMonth = 0;
  let recentLogs: {
    id: string;
    log_date: string;
    attendance_status: AttendanceStatus;
    surah: string | null;
    juz: number | null;
    student: { full_name: string } | null;
  }[] = [];

  if (groupIds.length > 0) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    const startOfMonthIso = startOfMonth.toISOString().slice(0, 10);

    const { data: students } = await admin
      .from("students")
      .select("id")
      .in("group_id", groupIds)
      .eq("status", "active");

    const studentIds = (students ?? []).map((s) => s.id as string);
    studentCount = studentIds.length;

    if (studentIds.length > 0) {
      const [{ count }, { data: recent }] = await Promise.all([
        admin
          .from("memorization_logs")
          .select("id", { count: "exact", head: true })
          .in("student_id", studentIds)
          .gte("log_date", startOfMonthIso),
        admin
          .from("memorization_logs")
          .select(
            "id, log_date, attendance_status, surah, juz, student:students(full_name)"
          )
          .in("student_id", studentIds)
          .order("log_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      logsThisMonth = count ?? 0;
      recentLogs = (recent ?? []) as unknown as typeof recentLogs;
    }
  }

  return (
    <div className="space-y-4">
      {/* CTA Cepat Input Setoran */}
      <Link
        href="/guru/input"
        className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#1D267D] to-[#2B3A9E] p-4 text-white shadow-[0_6px_18px_rgba(29,38,125,0.22)] hover:from-[#151C5E] hover:to-[#1D267D] transition-all"
      >
        <div>
          <p className="text-xs text-indigo-200">Pencatatan Cepat (&lt; 30 detik)</p>
          <p className="mt-0.5 text-lg font-bold">Input Setoran &amp; Absensi</p>
        </div>
        <PlusCircle className="h-8 w-8 shrink-0 text-indigo-100" />
      </Link>

      {/* Kartu Ringkasan (3 col mobile -> 3 col tablet/desktop) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Card className="p-3 sm:p-4 text-center">
          <p className="text-[11px] sm:text-xs text-slate-500">Kelompok</p>
          <p className="mt-1 text-fluid-kpi font-bold text-[#1D267D]">
            {groups?.length ?? 0}
          </p>
        </Card>
        <Card className="p-3 sm:p-4 text-center">
          <p className="text-[11px] sm:text-xs text-slate-500">Siswa Aktif</p>
          <p className="mt-1 text-fluid-kpi font-bold text-slate-900">
            {studentCount}
          </p>
        </Card>
        <Card className="p-3 sm:p-4 text-center">
          <p className="text-[11px] sm:text-xs text-slate-500">Setoran Bln Ini</p>
          <p className="mt-1 text-fluid-kpi font-bold text-emerald-700">
            {logsThisMonth}
          </p>
        </Card>
      </div>

      {/* Menu Cepat (2 col mobile -> 4 col iPad/Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link href="/guru/kelompok">
          <Card className="hover:border-emerald-300 transition-colors flex items-center gap-3 p-3.5">
            <Users className="h-5 w-5 text-emerald-700 shrink-0" />
            <span className="text-sm font-semibold text-slate-800">
              Kelompok Saya
            </span>
          </Card>
        </Link>
        <Link href="/guru/riwayat">
          <Card className="hover:border-emerald-300 transition-colors flex items-center gap-3 p-3.5">
            <ClipboardList className="h-5 w-5 text-emerald-700 shrink-0" />
            <span className="text-sm font-semibold text-slate-800">
              Riwayat &amp; Edit
            </span>
          </Card>
        </Link>
        <Link href="/guru/sertifikat">
          <Card className="hover:border-emerald-300 transition-colors flex items-center gap-3 p-3.5">
            <Award className="h-5 w-5 text-amber-700 shrink-0" />
            <span className="text-sm font-semibold text-slate-800">
              Ajukan Sertifikat
            </span>
          </Card>
        </Link>
        <Link href="/guru/riwayat#ekspor">
          <Card className="hover:border-emerald-300 transition-colors flex items-center gap-3 p-3.5">
            <FileSpreadsheet className="h-5 w-5 text-sky-700 shrink-0" />
            <span className="text-sm font-semibold text-slate-800">
              Ekspor Rekap
            </span>
          </Card>
        </Link>
      </div>

      {/* Setoran Terakhir */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">
            Catatan Terakhir
          </h2>
          <Link
            href="/guru/riwayat"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Lihat semua
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            Belum ada catatan setoran untuk kelompok Anda.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {log.student?.full_name ?? "-"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {formatShortDateId(log.log_date)} &middot;{" "}
                    {log.surah
                      ? `Juz ${log.juz} ${log.surah}`
                      : ATTENDANCE_LABEL[log.attendance_status]}
                  </p>
                </div>
                <span className="text-xs font-medium text-emerald-700 shrink-0">
                  {ATTENDANCE_LABEL[log.attendance_status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
