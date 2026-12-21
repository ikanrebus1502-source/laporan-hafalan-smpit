import React from "react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Group, Student } from "@/types";
import { StudentsClient } from "./StudentsClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminStudentsPage() {
  const admin = createAdminSupabaseClient();

  const [{ data: students }, { data: groups }] = await Promise.all([
    admin
      .from("students")
      .select(
        "id, nis, full_name, gender, parent_name, group_id, status, photo_url, photo_file_id, group:groups(id, name, academic_year, teacher_id)"
      )
      .order("full_name", { ascending: true }),
    admin
      .from("groups")
      .select("id, name, academic_year")
      .order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Master Data Siswa"
        title="Data Siswa & Akses Orang Tua"
        description="Kelola siswa, pindah kelas/kelompok tanpa menghapus riwayat setoran, cetak kartu NIS + PIN wali, dan impor massal via Excel/CSV."
        badge={`${students?.length ?? 0} Siswa`}
      />
      <StudentsClient
        students={(students ?? []) as unknown as Student[]}
        groups={(groups ?? []) as Pick<Group, "id" | "name" | "academic_year">[]}
      />
    </div>
  );
}
