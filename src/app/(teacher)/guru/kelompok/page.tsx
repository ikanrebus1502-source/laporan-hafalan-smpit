import React from "react";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { Badge, Card, EmptyState } from "@/components/ui";

export default async function TeacherGroupsPage() {
  const teacher = await requireTeacher();
  const admin = createAdminSupabaseClient();

  const { data: groups } = await admin
    .from("groups")
    .select("id, name, academic_year")
    .eq("teacher_id", teacher.id)
    .order("name", { ascending: true });

  const groupIds = (groups ?? []).map((g) => g.id as string);

  const { data: students } =
    groupIds.length > 0
      ? await admin
          .from("students")
          .select("id, nis, full_name, gender, group_id, status")
          .in("group_id", groupIds)
          .eq("status", "active")
          .order("full_name", { ascending: true })
      : { data: [] };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Kelompok Saya</h2>
        <p className="text-sm text-slate-600">
          Pilih siswa untuk langsung mencatat setoran &amp; absensi.
        </p>
      </div>

      {!groups || groups.length === 0 ? (
        <EmptyState
          title="Belum ada kelompok ditugaskan"
          description="Hubungi Admin untuk menugaskan Kelas/Kelompok Tahfidz kepada Anda."
        />
      ) : (
        groups.map((group) => {
          const groupStudents = (students ?? []).filter(
            (s) => s.group_id === group.id
          );

          return (
            <Card key={group.id as string} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {group.name as string}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tahun Ajaran {group.academic_year as string}
                  </p>
                </div>
                <Badge variant="emerald">{groupStudents.length} Siswa</Badge>
              </div>

              {groupStudents.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">
                  Belum ada siswa aktif di kelompok ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {groupStudents.map((s) => (
                    <div
                      key={s.id as string}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {s.full_name as string}
                        </p>
                        <p className="text-xs text-slate-500">
                          NIS: {s.nis as string} ({s.gender as string})
                        </p>
                      </div>
                      <Link
                        href={`/guru/input?studentId=${s.id as string}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 shrink-0"
                      >
                        <PlusCircle className="h-4 w-4" />
                        Setor
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })
      )}
    </div>
  );
}
