import React from "react";
import { getSchoolSettings } from "@/lib/auth/guards";
import { SettingsForm } from "./SettingsForm";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";

export default async function AdminSettingsPage() {
  const school = await getSchoolSettings();

  return (
    <div className="space-y-6 max-w-4xl">
      <AdminPageBanner
        eyebrow="Konfigurasi Sekolah & Media"
        title="Pengaturan Sekolah"
        description="Kelola profil SMPIT Amal Insani Jepara, Logo, TTD Kepala Sekolah & Koordinator Tahfidz (Choose File -> Google Drive), Banner, dan mode skala nilai."
      />
      <SettingsForm school={school} />
    </div>
  );
}
