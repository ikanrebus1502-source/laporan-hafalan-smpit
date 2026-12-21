import React from "react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { StaffUser } from "@/types";
import { TeachersClient } from "./TeachersClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminTeachersPage() {
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("users")
    .select("id, name, username, role, is_active, avatar_url, avatar_file_id, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Master Data Pengajar"
        title="Data Guru Tahfidz & Admin"
        description="Kelola akun Guru Tahfidz dan Admin beserta foto profil serta status aktif pengajar."
        badge={`${data?.length ?? 0} Akun`}
      />
      <TeachersClient initialTeachers={(data ?? []) as StaffUser[]} />
    </div>
  );
}
