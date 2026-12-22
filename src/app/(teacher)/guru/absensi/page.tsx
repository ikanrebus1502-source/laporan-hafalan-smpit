import React from "react";
import { requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { EmptyState } from "@/components/ui";
import { TeacherAttendanceClient } from "./TeacherAttendanceClient";
import type { AttendanceStatus } from "@/types";

export default async function TeacherAttendancePage() {
  const teacher = await requireTeacher();
  const admin = createAdminSupabaseClient();

  const { data: groups } = await admin
    .from("groups")
    .select("id, name, academic_year")
    .eq("teacher_id", teacher.id)
    .order("name", { ascending: true });

  const groupIds = (groups ?? []).map((g) => String(g.id));
  const groupNameMap = new Map(
    (groups ?? []).map((g) => [String(g.id), String(g.name)])
  );

  const { data: students } =
    groupIds.length > 0
      ? await admin
          .from("students")
          .select("id, nis, full_name, group_id")
          .in("group_id", groupIds)
          .eq("status", "active")
          .order("full_name", { ascending: true })
      : { data: [] };

  const studentList = (students ?? []).map((s) => ({
    id: String(s.id),
    nis: String(s.nis),
    full_name: String(s.full_name),
    group_id: String(s.group_id ?? ""),
    group_name: groupNameMap.get(String(s.group_id ?? "")) ?? "-",
  }));

  const studentIds = studentList.map((s) => s.id);
  const { data: recentLogs } =
    studentIds.length > 0
      ? await admin
          .from("memorization_logs")
          .select("id, student_id, log_date, attendance_status, notes")
          .in("student_id", studentIds)
          .order("log_date", { ascending: false })
          .limit(200)
      : { data: [] };

  const existingLogs = (recentLogs ?? []) as {
    id: string;
    student_id: string;
    log_date: string;
    attendance_status: AttendanceStatus;
    notes: string | null;
  }[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Absensi Kelas</h2>
        <p className="text-sm text-slate-600">
          Catat kehadiran seluruh siswa bimbingan Anda sekaligus dalam 1 klik.
        </p>
      </div>

      {studentList.length === 0 ? (
        <EmptyState
          title="Belum ada siswa bimbingan"
          description="Pastikan Admin sudah menugaskan Kelas/Kelompok dan memasukkan siswa aktif ke kelompok Anda."
        />
      ) : (
        <TeacherAttendanceClient
          groups={(groups ?? []).map((g) => ({
            id: String(g.id),
            name: String(g.name),
          }))}
          students={studentList}
          existingLogs={existingLogs}
        />
      )}
    </div>
  );
}
