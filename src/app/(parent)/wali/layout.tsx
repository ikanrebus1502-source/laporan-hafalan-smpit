import React from "react";
import { requireParent } from "@/lib/auth/guards";
import { MobileShell } from "@/components/layout/MobileShell";
import { TabSessionGuard } from "@/components/auth/TabSessionGuard";

export default async function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { student, school } = await requireParent();

  return (
    <TabSessionGuard expectedRole="parent">
      <MobileShell
        role="parent"
        title={student.full_name}
        subtitle={`${student.group?.name ?? "Belum ada kelompok"} · ${school.name}`}
        logoUrl={school.logo_url || "/logo-smpit.jpg"}
      >
        {children}
      </MobileShell>
    </TabSessionGuard>
  );
}
