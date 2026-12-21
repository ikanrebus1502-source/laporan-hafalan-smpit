import React from "react";
import { requireAdmin, getSchoolSettings } from "@/lib/auth/guards";
import { AdminShell } from "@/components/layout/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const school = await getSchoolSettings();

  return (
    <AdminShell
      schoolName={school.name}
      logoUrl={school.logo_url || "/logo-smpit.jpg"}
      bannerUrl={school.banner_url ?? null}
      userName={admin.name}
      userAvatarUrl={admin.avatar_url ?? null}
    >
      {children}
    </AdminShell>
  );
}
