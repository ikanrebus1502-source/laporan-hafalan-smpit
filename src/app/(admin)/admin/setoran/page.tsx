import React from "react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getSchoolSettings } from "@/lib/auth/guards";
import type { Group, MemorizationLog } from "@/types";
import { AdminLogsClient } from "./AdminLogsClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminLogsPage() {
  const admin = createAdminSupabaseClient();
  const [school, { data: logs }, { data: groups }] = await Promise.all([
    getSchoolSettings(),
    admin
      .from("memorization_logs")
      .select(
        "*, student:students(id, nis, full_name, group_id, group:groups(id, name)), teacher:users(id, name)"
      )
      .order("log_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200),
    admin.from("groups").select("id, name").order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Monitoring Hafalan"
        title="Setoran & Absensi Seluruh Kelompok"
        description="Pantau dan koreksi catatan setoran Ziyadah, Muroja'ah, kehadiran, serta nilai bacaan dari semua kelas/kelompok."
        badge={`${logs?.length ?? 0} Catatan`}
      />
      <AdminLogsClient
        logs={(logs ?? []) as unknown as MemorizationLog[]}
        groups={(groups ?? []) as Pick<Group, "id" | "name">[]}
        gradingMode={school.grading_mode}
      />
    </div>
  );
}
