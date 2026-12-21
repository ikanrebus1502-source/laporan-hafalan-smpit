import React from "react";
import { requireAdmin, getSchoolSettings } from "@/lib/auth/guards";
import { AdminShell } from "@/components/layout/AdminShell";
import { TabSessionGuard } from "@/components/auth/TabSessionGuard";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const school = await getSchoolSettings();

  return (
    <TabSessionGuard expectedRole="admin">
      <AdminShell
        schoolName={school.name}
        logoUrl={school.logo_url || "/logo-smpit.jpg"}
        bannerUrl={school.banner_url ?? null}
        userName={admin.name}
        userAvatarUrl={admin.avatar_url ?? null}
      >
        {children}
      </AdminShell>
    </TabSessionGuard>
  );
}
