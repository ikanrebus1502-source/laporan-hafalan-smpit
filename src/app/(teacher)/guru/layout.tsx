import React from "react";
import { requireTeacher, getSchoolSettings } from "@/lib/auth/guards";
import { MobileShell } from "@/components/layout/MobileShell";
import { TabSessionGuard } from "@/components/auth/TabSessionGuard";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = await requireTeacher();
  const school = await getSchoolSettings();

  return (
    <TabSessionGuard expectedRole="teacher">
      <MobileShell
        role="teacher"
        title={teacher.name}
        subtitle={`Guru Tahfidz · ${school.name}`}
        logoUrl={school.logo_url || "/logo-smpit.jpg"}
      >
        {children}
      </MobileShell>
    </TabSessionGuard>
  );
}
