import { cache } from "react";
import { redirect } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getParentSession } from "@/lib/auth/parent-session";
import {
  extractSidFromCredential,
  getStaffSession,
} from "@/lib/auth/staff-session";
import type { School, StaffUser, Student } from "@/types";

const FRESH_LOGIN_GRACE_SECONDS = 12;

function isFreshlyMintedSession(iat?: number): boolean {
  if (typeof iat !== "number") return false;
  const age = Math.floor(Date.now() / 1000) - iat;
  return age >= -5 && age <= FRESH_LOGIN_GRACE_SECONDS;
}

export const getCurrentStaff = cache(async (): Promise<StaffUser | null> => {
  const session = await getStaffSession();
  if (!session || !session.sid) return null;

  const admin = createAdminSupabaseClient();
  const { data: profile } = await admin
    .from("users")
    .select(
      "id, name, username, password_hash, role, is_active, avatar_url, avatar_file_id, created_at"
    )
    .eq("id", session.userId)
    .single();

  if (!profile || !profile.is_active) return null;

  // Verifikasi 1 Akun = 1 Perangkat: tolak jika sid sudah tergantikan oleh login di perangkat lain
  // (Izinkan masa transisi singkat bagi sesi yang baru saja login saat after() menyimpan sid ke Sheets)
  const activeSid = extractSidFromCredential(
    (profile as { password_hash?: string | null }).password_hash
  );
  if (
    !isFreshlyMintedSession(session.iat) &&
    (!activeSid || activeSid !== session.sid)
  ) {
    return null;
  }

  return {
    id: String(profile.id),
    name: String(profile.name),
    username: String(profile.username),
    role: profile.role === "admin" ? "admin" : "teacher",
    is_active: Boolean(profile.is_active),
    avatar_url: (profile.avatar_url as string | null) ?? null,
    avatar_file_id: (profile.avatar_file_id as string | null) ?? null,
    created_at: String(profile.created_at ?? ""),
  };
});

export async function requireAdmin(): Promise<StaffUser> {
  const session = await getStaffSession();
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(
      session ? "/login?tab=staff&reason=other_device" : "/login?tab=staff"
    );
  }
  if (staff.role !== "admin") {
    redirect("/guru");
  }
  return staff;
}

export async function requireTeacher(): Promise<StaffUser> {
  const session = await getStaffSession();
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(
      session ? "/login?tab=staff&reason=other_device" : "/login?tab=staff"
    );
  }
  if (staff.role !== "teacher") {
    redirect("/admin");
  }
  return staff;
}

export async function requireStaff(): Promise<StaffUser> {
  const session = await getStaffSession();
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(
      session ? "/login?tab=staff&reason=other_device" : "/login?tab=staff"
    );
  }
  return staff;
}

export async function requireParent(): Promise<{
  student: Student;
  school: School;
}> {
  const session = await getParentSession();
  if (!session || !session.sid) {
    redirect("/login?tab=wali");
  }

  const admin = createAdminSupabaseClient();
  const { data: studentData } = await admin
    .from("students")
    .select(
      "id, nis, pin_hash, full_name, gender, parent_name, group_id, status, photo_url, group:groups(id, name, academic_year, teacher_id, teacher:users(id, name))"
    )
    .eq("id", session.studentId)
    .eq("nis", session.nis)
    .single();

  if (!studentData) {
    redirect("/login?tab=wali");
  }

  const activeSid = extractSidFromCredential(
    (studentData as { pin_hash?: string | null }).pin_hash
  );
  if (
    !isFreshlyMintedSession(session.iat) &&
    (!activeSid || activeSid !== session.sid)
  ) {
    redirect("/login?tab=wali&reason=other_device");
  }

  const school = await getSchoolSettings();
  const cleanStudent = { ...(studentData as Record<string, unknown>) };
  delete cleanStudent.pin_hash;

  return {
    student: cleanStudent as unknown as Student,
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
