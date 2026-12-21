import React from "react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Group, StaffUser } from "@/types";
import { GroupsClient } from "./GroupsClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminGroupsPage() {
  const admin = createAdminSupabaseClient();
  const [{ data: groups }, { data: teachers }] = await Promise.all([
    admin
      .from("groups")
      .select("id, name, teacher_id, academic_year, teacher:users(id, name, username)")
      .order("name", { ascending: true }),
    admin
      .from("users")
      .select("id, name")
      .eq("role", "teacher")
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Pengelompokan Rombel"
        title="Kelas / Kelompok Tahfidz"
        description="Atur kelas atau kelompok bimbingan tahfidz beserta Guru Tahfidz pengampunya per tahun ajaran."
        badge={`${groups?.length ?? 0} Kelompok`}
      />
      <GroupsClient
        groups={(groups ?? []) as unknown as Group[]}
        teachers={(teachers ?? []) as Pick<StaffUser, "id" | "name">[]}
      />
    </div>
  );
}
