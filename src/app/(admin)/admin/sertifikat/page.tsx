import React from "react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getSchoolSettings } from "@/lib/auth/guards";
import type { Certificate } from "@/types";
import { AdminCertClient } from "./AdminCertClient";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminCertificatesPage() {
  const admin = createAdminSupabaseClient();
  const [school, { data: certificates }] = await Promise.all([
    getSchoolSettings(),
    admin
      .from("certificates")
      .select("*, student:students(id, nis, full_name, group:groups(id, name))")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageBanner
        eyebrow="Sertifikasi Resmi Sekolah"
        title="Persetujuan & Penerbitan e-Sertifikat"
        description="Tinjau pengajuan e-Sertifikat dari Guru Tahfidz, cek pratinjau A4 Landscape, lalu terbitkan nomor seri resmi ke Portal Orang Tua."
        badge={`${certificates?.length ?? 0} Sertifikat`}
      />
      <AdminCertClient
        certificates={(certificates ?? []) as unknown as Certificate[]}
        school={school}
      />
    </div>
  );
}
