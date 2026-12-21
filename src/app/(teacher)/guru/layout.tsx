import React from "react";
import { requireTeacher, getSchoolSettings } from "@/lib/auth/guards";
import { MobileShell } from "@/components/layout/MobileShell";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = await requireTeacher();
  const school = await getSchoolSettings();

  return (
    <MobileShell
      role="teacher"
      title={teacher.name}
      subtitle={`Guru Tahfidz · ${school.name}`}
      logoUrl={school.logo_url || "/logo-smpit.jpg"}
    >
      {children}
    </MobileShell>
  );
}
