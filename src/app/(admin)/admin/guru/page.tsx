import React from "react";
import { requireAdmin } from "@/lib/auth/guards";
import { revealPasswordForAdmin } from "@/lib/auth/staff-session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { StaffUser } from "@/types";
import { TeachersClient } from "./TeachersClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminTeachersPage() {
  const currentAdmin = await requireAdmin();
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("users")
    .select(
      "id, name, username, password_hash, role, is_active, avatar_url, avatar_file_id, created_at"
    )
    .order("created_at", { ascending: false });

  const teachers: StaffUser[] = ((data ?? []) as Record<string, unknown>[]).map(
    (u) => ({
      id: String(u.id ?? ""),
      name: String(u.name ?? ""),
      username: String(u.username ?? ""),
      role: (u.role === "admin" ? "admin" : "teacher") as StaffUser["role"],
      is_active: Boolean(u.is_active),
      avatar_url: (u.avatar_url as string | null) ?? null,
      avatar_file_id: (u.avatar_file_id as string | null) ?? null,
      visible_password: revealPasswordForAdmin(
        u.password_hash as string | null | undefined
      ),
      created_at: String(u.created_at ?? ""),
    })
  );

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Master Data Pengajar"
        title="Data Guru Tahfidz & Admin"
        description="Kelola akun Guru Tahfidz dan Admin beserta password login, foto profil, serta status aktif pengajar."
        badge={`${teachers.length} Akun`}
      />
      <TeachersClient
        initialTeachers={teachers}
        currentAdminId={currentAdmin.id}
      />
    </div>
  );
}
