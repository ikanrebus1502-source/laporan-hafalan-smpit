import { cache } from "react";
import { redirect } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getParentSession } from "@/lib/auth/parent-session";
import { getStaffSession } from "@/lib/auth/staff-session";
import type { School, StaffUser, Student } from "@/types";

export const getCurrentStaff = cache(async (): Promise<StaffUser | null> => {
  const session = await getStaffSession();
  if (!session) return null;

  const admin = createAdminSupabaseClient();
  const { data: profile } = await admin
    .from("users")
    .select("id, name, username, role, is_active, avatar_url, avatar_file_id, created_at")
    .eq("id", session.userId)
    .single();

  if (!profile || !profile.is_active) return null;
  return profile as unknown as StaffUser;
});

export async function requireAdmin(): Promise<StaffUser> {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/login?tab=staff");
  }
  if (staff.role !== "admin") {
    redirect("/guru");
  }
  return staff;
}

export async function requireTeacher(): Promise<StaffUser> {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/login?tab=staff");
  }
  if (staff.role !== "teacher") {
    redirect("/admin");
  }
  return staff;
}

export async function requireStaff(): Promise<StaffUser> {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/login?tab=staff");
  }
  return staff;
}

export async function requireParent(): Promise<{
  student: Student;
  school: School;
}> {
  const session = await getParentSession();
  if (!session) {
    redirect("/login?tab=wali");
  }

  const admin = createAdminSupabaseClient();
  const { data: studentData } = await admin
    .from("students")
    .select(
      "id, nis, full_name, gender, parent_name, group_id, status, photo_url, group:groups(id, name, academic_year, teacher_id, teacher:users(id, name))"
    )
    .eq("id", session.studentId)
    .eq("nis", session.nis)
    .single();

  if (!studentData) {
    redirect("/login?tab=wali");
  }

  const school = await getSchoolSettings();

  return {
    student: studentData as unknown as Student,
    school,
  };
}

let cachedSchool: { data: School; expiresAt: number } | null = null;

export function invalidateSchoolSettingsCache() {
  cachedSchool = null;
}

export const getSchoolSettings = cache(async (): Promise<School> => {
  if (cachedSchool && Date.now() < cachedSchool.expiresAt) {
    return cachedSchool.data;
  }

  const admin = createAdminSupabaseClient();
  const { data } = await admin.from("schools").select("*").limit(1).single();
  const resolved: School = (data as unknown as School | null) ?? {
    id: "default",
    name: "SMPIT Amal Insani Jepara",
    address: "Jepara, Jawa Tengah",
    logo_url: null,
    leader_name: "Kepala SMPIT Amal Insani Jepara",
    signature_url: null,
    coordinator_name: "Koordinator Tahfidz",
    coordinator_signature_url: null,
    grading_mode: "numeric",
    updated_at: new Date().toISOString(),
  };

  cachedSchool = { data: resolved, expiresAt: Date.now() + 30_000 };
  return resolved;
});
