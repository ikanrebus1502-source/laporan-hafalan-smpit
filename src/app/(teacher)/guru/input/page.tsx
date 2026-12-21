import React from "react";
import { getSchoolSettings, requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { EmptyState } from "@/components/ui";
import { InputSetoranForm } from "./InputSetoranForm";

export default async function TeacherInputPage({
  searchParams,
}: {
  searchParams: Promise<{ studentId?: string }>;
}) {
  const teacher = await requireTeacher();
  const school = await getSchoolSettings();
  const params = await searchParams;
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

  const studentOptions = (students ?? []).map((s) => ({
    id: s.id as string,
    nis: s.nis as string,
    full_name: s.full_name as string,
    group_name: groupNameMap.get(s.group_id as string) ?? "-",
  }));

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Input Setoran &amp; Absensi
        </h2>
        <p className="text-sm text-slate-600">
          Skala nilai aktif:{" "}
          <strong>
            {school.grading_mode === "predicate"
              ? "Predikat (A/B/C/D)"
              : "Angka (0–100)"}
          </strong>
        </p>
      </div>

      {studentOptions.length === 0 ? (
        <EmptyState
          title="Belum ada siswa bimbingan"
          description="Pastikan Admin sudah menugaskan Kelas/Kelompok dan memasukkan siswa aktif."
        />
      ) : (
        <InputSetoranForm
          students={studentOptions}
          gradingMode={school.grading_mode}
          initialStudentId={params.studentId}
        />
      )}
    </div>
  );
}
