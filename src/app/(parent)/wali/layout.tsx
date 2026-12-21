import React from "react";
import { requireParent } from "@/lib/auth/guards";
import { MobileShell } from "@/components/layout/MobileShell";

export default async function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { student, school } = await requireParent();

  return (
    <MobileShell
      role="parent"
      title={student.full_name}
      subtitle={`${student.group?.name ?? "Belum ada kelompok"} · ${school.name}`}
      logoUrl={school.logo_url || "/logo-smpit.jpg"}
    >
      {children}
    </MobileShell>
  );
}
