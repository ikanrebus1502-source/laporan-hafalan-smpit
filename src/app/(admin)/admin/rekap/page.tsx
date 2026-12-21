import React from "react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Group } from "@/types";
import { AdminRecapClient } from "./AdminRecapClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminRecapPage() {
  const admin = createAdminSupabaseClient();
  const { data: groups } = await admin
    .from("groups")
    .select("id, name, academic_year")
    .order("name", { ascending: true });

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Arsip & Pelaporan"
        title="Laporan & Rekap Tahfidz"
        description="Filter dan ekspor rekap kehadiran, ketekunan setor, dan nilai bacaan siswa dalam format Excel (.xlsx), CSV, atau PDF siap cetak."
      />
      <AdminRecapClient
        groups={(groups ?? []) as Pick<Group, "id" | "name" | "academic_year">[]}
      />
    </div>
  );
}
