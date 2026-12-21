import React from "react";
import { getSchoolSettings, requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Group, MemorizationLog } from "@/types";
import { TeacherHistoryClient } from "./TeacherHistoryClient";

export default async function TeacherHistoryPage() {
  const teacher = await requireTeacher();
  const school = await getSchoolSettings();
  const admin = createAdminSupabaseClient();

  const { data: groups } = await admin
    .from("groups")
    .select("id, name")
    .eq("teacher_id", teacher.id)
    .order("name", { ascending: true });

  const groupIds = (groups ?? []).map((g) => g.id as string);

  const { data: students } =
    groupIds.length > 0
      ? await admin.from("students").select("id").in("group_id", groupIds)
      : { data: [] };

  const studentIds = (students ?? []).map((s) => s.id as string);

  const { data: logs } =
    studentIds.length > 0
      ? await admin
          .from("memorization_logs")
          .select(
            "*, student:students(id, nis, full_name, group_id, group:groups(id, name))"
          )
          .in("student_id", studentIds)
          .order("log_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100)
      : { data: [] };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Riwayat Setoran &amp; Rekap
        </h2>
        <p className="text-sm text-slate-600">
          Lihat, perbaiki salah input, atau ekspor rekap kelompok bimbingan Anda.
        </p>
      </div>
      <TeacherHistoryClient
        logs={(logs ?? []) as unknown as MemorizationLog[]}
        groups={(groups ?? []) as Pick<Group, "id" | "name">[]}
        gradingMode={school.grading_mode}
      />
    </div>
  );
}
