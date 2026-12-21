import React from "react";
import { requireParent } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { MemorizationLog } from "@/types";
import { Badge, Card, EmptyState } from "@/components/ui";
import {
  ATTENDANCE_LABEL,
  formatDateId,
  PUNCTUALITY_LABEL,
} from "@/lib/utils";

export default async function ParentAttendancePage() {
  const { student } = await requireParent();
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("memorization_logs")
    .select("id, log_date, attendance_status, punctuality_status, notes")
    .eq("student_id", student.id)
    .order("log_date", { ascending: false });

  const logs = (data ?? []) as Pick<
    MemorizationLog,
    "id" | "log_date" | "attendance_status" | "punctuality_status" | "notes"
  >[];

  const counts = {
    hadir: logs.filter((l) => l.attendance_status === "hadir").length,
    izin: logs.filter((l) => l.attendance_status === "izin").length,
    sakit: logs.filter((l) => l.attendance_status === "sakit").length,
    alpa: logs.filter((l) => l.attendance_status === "alpa").length,
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Absensi &amp; Ketekunan
        </h2>
        <p className="text-sm text-slate-600">
          Rekap kehadiran pertemuan tahfidz dan ketekunan menyetorkan hafalan.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Card className="p-3 text-center">
          <p className="text-xs text-slate-500">Hadir</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {counts.hadir}
          </p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-xs text-slate-500">Izin</p>
          <p className="mt-1 text-xl font-bold text-amber-700">{counts.izin}</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-xs text-slate-500">Sakit</p>
          <p className="mt-1 text-xl font-bold text-sky-700">{counts.sakit}</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-xs text-slate-500">Alpa</p>
          <p className="mt-1 text-xl font-bold text-red-600">{counts.alpa}</p>
        </Card>
      </div>

      {logs.length === 0 ? (
        <EmptyState
          title="Belum ada data absensi"
          description="Kehadiran pertemuan tahfidz anak Anda akan tampil di sini."
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-slate-100">
            {logs.map((l) => (
              <div
                key={l.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateId(l.log_date)}
                  </p>
                  {l.notes ? (
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {l.notes}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                  <Badge
                    variant={
                      l.attendance_status === "hadir"
                        ? "emerald"
                        : l.attendance_status === "alpa"
                          ? "red"
                          : "amber"
                    }
                  >
                    {ATTENDANCE_LABEL[l.attendance_status]}
                  </Badge>
                  <Badge variant="neutral">
                    {PUNCTUALITY_LABEL[l.punctuality_status]}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
