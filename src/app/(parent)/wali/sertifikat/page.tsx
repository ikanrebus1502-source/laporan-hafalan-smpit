import React from "react";
import { Award, Download } from "lucide-react";
import { requireParent } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Certificate } from "@/types";
import { Badge, Card, EmptyState } from "@/components/ui";
import { formatDateId } from "@/lib/utils";

export default async function ParentCertificatesPage() {
  const { student } = await requireParent();
  const admin = createAdminSupabaseClient();

  // Hanya tampilkan sertifikat berstatus 'published' milik anak ini
  const { data } = await admin
    .from("certificates")
    .select("*")
    .eq("student_id", student.id)
    .eq("status", "published")
    .order("issued_date", { ascending: false });

  const certificates = (data ?? []) as Certificate[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">e-Sertifikat</h2>
        <p className="text-sm text-slate-600">
          Unduh e-Sertifikat tahfidz resmi ukuran A4 Landscape siap cetak.
        </p>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          title="Belum ada e-Sertifikat terbit"
          description="Sertifikat akan muncul di sini setelah diajukan Guru Tahfidz dan disetujui Admin sekolah."
        />
      ) : (
        <div className="space-y-3">
          {certificates.map((cert) => (
            <Card key={cert.id} className="space-y-3 border-amber-200">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {cert.title}
                    </p>
                    <p className="text-xs font-semibold text-emerald-800 mt-0.5">
                      {cert.achievement_type} &middot; Predikat:{" "}
                      {cert.predicate_or_score}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      No: {cert.certificate_number ?? "-"} &middot; Terbit:{" "}
                      {formatDateId(cert.issued_date)}
                    </p>
                  </div>
                </div>
                <Badge variant="emerald">Terbit</Badge>
              </div>

              <a
                href={`/api/certificates/${cert.id}/pdf`}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
              >
                <Download className="h-4 w-4" />
                Unduh PDF (A4 Landscape)
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
