import React from "react";
import { requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Certificate } from "@/types";
import { TeacherCertClient } from "./TeacherCertClient";

export default async function TeacherCertificatesPage() {
  const teacher = await requireTeacher();
  const admin = createAdminSupabaseClient();

  const { data: groups } = await admin
    .from("groups")
    .select("id, name")
    .eq("teacher_id", teacher.id)
    .order("name", { ascending: true });

  const groupIds = (groups ?? []).map((g) => g.id as string);
  const groupNameMap = new Map(
    (groups ?? []).map((g) => [g.id as string, g.name as string])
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

  const studentIds = (students ?? []).map((s) => s.id as string);

  const { data: certificates } =
    studentIds.length > 0
      ? await admin
          .from("certificates")
          .select("*, student:students(id, nis, full_name)")
          .in("student_id", studentIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  const studentOptions = (students ?? []).map((s) => ({
    id: s.id as string,
    nis: s.nis as string,
    full_name: s.full_name as string,
    group_name: groupNameMap.get(s.group_id as string) ?? "-",
  }));

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">e-Sertifikat</h2>
        <p className="text-sm text-slate-600">
          Ajukan penerbitan e-Sertifikat tahfidz siswa kepada Admin.
        </p>
      </div>
      <TeacherCertClient
        students={studentOptions}
        certificates={(certificates ?? []) as unknown as Certificate[]}
      />
    </div>
  );
}
