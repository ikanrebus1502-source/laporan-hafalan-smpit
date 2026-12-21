import React from "react";
import { requireParent } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { MemorizationLog } from "@/types";
import { ParentHistoryClient } from "./ParentHistoryClient";

export default async function ParentHistoryPage() {
  const { student, school } = await requireParent();
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("memorization_logs")
    .select("*")
    .eq("student_id", student.id)
    .order("log_date", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Riwayat Setoran</h2>
        <p className="text-sm text-slate-600">
          Daftar setoran Ziyadah, Muroja&apos;ah, nilai bacaan, dan catatan Guru
          Tahfidz.
        </p>
      </div>
      <ParentHistoryClient
        logs={(data ?? []) as MemorizationLog[]}
        gradingMode={school.grading_mode}
      />
    </div>
  );
}
