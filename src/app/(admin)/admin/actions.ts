"use server";

import { revalidatePath } from "next/cache";
import { invalidateSchoolSettingsCache, requireAdmin } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generatePin, hashPin } from "@/lib/auth/parent-session";
import {
  attachSidToCredential,
  getStaffSession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth/staff-session";
import {
  certificateUpdateSchema,
  groupSchema,
  memorizationLogSchema,
  schoolSettingsSchema,
  studentSchema,
  teacherCreateSchema,
  teacherUpdateSchema,
} from "@/lib/validators";
import type { ActionResult } from "@/types";
import { getTodayIso } from "@/lib/utils";

// ---------------------------------------------------------------------------
// 1. PENGATURAN SEKOLAH (Logo, TTD, Banner via Choose File -> Google Drive)
// ---------------------------------------------------------------------------
export async function saveSchoolSettingsAction(payload: {
  name: string;
  address: string;
  leader_name: string;
  coordinator_name?: string;
  grading_mode: "numeric" | "predicate";
  logo_url: string | null;
  logo_file_id: string | null;
  signature_url: string | null;
  signature_file_id: string | null;
  coordinator_signature_url?: string | null;
  coordinator_signature_file_id?: string | null;
  banner_url: string | null;
  banner_file_id: string | null;
}): Promise<ActionResult> {
  await requireAdmin();

  const parsed = schoolSettingsSchema.safeParse({
    name: payload.name,
    address: payload.address,
    leader_name: payload.leader_name,
    grading_mode: payload.grading_mode,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data pengaturan tidak valid.",
    };
  }

  const admin = createAdminSupabaseClient();
  const { data: existing } = await admin
    .from("schools")
    .select("id")
    .limit(1)
    .single();

  const mediaFields = {
    coordinator_name: (payload.coordinator_name ?? "").trim() || "Koordinator Tahfidz",
    logo_url: payload.logo_url,
    logo_file_id: payload.logo_file_id,
    signature_url: payload.signature_url,
    signature_file_id: payload.signature_file_id,
    coordinator_signature_url: payload.coordinator_signature_url ?? null,
    coordinator_signature_file_id: payload.coordinator_signature_file_id ?? null,
    banner_url: payload.banner_url,
    banner_file_id: payload.banner_file_id,
  };

  if (existing?.id) {
    const { error } = await admin
      .from("schools")
      .update({
        ...parsed.data,
        ...mediaFields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);

    if (error) {
      return { success: false, message: `Gagal menyimpan pengaturan: ${error.message}` };
    }
  } else {
    const { error } = await admin.from("schools").insert({
      ...parsed.data,
      ...mediaFields,
    });
    if (error) {
      return { success: false, message: `Gagal membuat pengaturan: ${error.message}` };
    }
  }

  invalidateSchoolSettingsCache();
  revalidatePath("/admin", "layout");
  revalidatePath("/login");
  return { success: true, message: "Pengaturan sekolah & media berhasil disimpan." };
}

// ---------------------------------------------------------------------------
// 2. MASTER DATA GURU TAHFIDZ
// ---------------------------------------------------------------------------
export async function createTeacherAction(payload: {
  name: string;
  username: string;
  password: string;
  role: "admin" | "teacher";
  avatar_url?: string | null;
  avatar_file_id?: string | null;
}): Promise<ActionResult> {
  await requireAdmin();

  const parsed = teacherCreateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data guru tidak valid.",
    };
  }

  const normalizedUsername = parsed.data.username.toLowerCase();
  const admin = createAdminSupabaseClient();

  const { data: existingUsers } = await admin
    .from("users")
    .select("id, username");
  const duplicate = (
    (existingUsers ?? []) as unknown as { id: string; username: string }[]
  ).some(
    (u) => String(u.username || "").toLowerCase() === normalizedUsername
  );

  if (duplicate) {
    return {
      success: false,
      message: `Username "${normalizedUsername}" sudah dipakai akun lain.`,
    };
  }

  const { error: profileErr } = await admin.from("users").insert({
    id: crypto.randomUUID(),
    name: parsed.data.name,
    username: normalizedUsername,
    password_hash: hashPassword(parsed.data.password),
    role: parsed.data.role,
    is_active: true,
    avatar_url: payload.avatar_url ?? null,
    avatar_file_id: payload.avatar_file_id ?? null,
  });

  if (profileErr) {
    return {
      success: false,
      message: `Gagal menyimpan akun guru: ${profileErr.message}`,
    };
  }

  revalidatePath("/admin/guru");
  revalidatePath("/admin/kelompok");
  return {
    success: true,
    message: `Akun "${normalizedUsername}" berhasil ditambahkan.`,
  };
}

export async function updateTeacherAction(payload: {
  id: string;
  name: string;
  role: "admin" | "teacher";
  is_active: boolean;
  password?: string;
  avatar_url?: string | null;
  avatar_file_id?: string | null;
}): Promise<ActionResult> {
  const currentAdmin = await requireAdmin();

  const parsed = teacherUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data guru tidak valid.",
    };
  }

  if (parsed.data.id === currentAdmin.id && !parsed.data.is_active) {
    return {
      success: false,
      message: "Anda tidak dapat menonaktifkan akun Admin yang sedang digunakan.",
    };
  }

  const admin = createAdminSupabaseClient();
  const updateData: Record<string, unknown> = {
    name: parsed.data.name,
    role: parsed.data.role,
    is_active: parsed.data.is_active,
  };
  if (parsed.data.password && parsed.data.password.length >= 6) {
    const newHash = hashPassword(parsed.data.password);
    if (parsed.data.id === currentAdmin.id) {
      const currentSess = await getStaffSession();
      updateData.password_hash = currentSess?.sid
        ? attachSidToCredential(newHash, currentSess.sid)
        : newHash;
    } else {
      updateData.password_hash = newHash;
    }
  }
  if (payload.avatar_url !== undefined) updateData.avatar_url = payload.avatar_url;
  if (payload.avatar_file_id !== undefined)
    updateData.avatar_file_id = payload.avatar_file_id;

  const { error } = await admin
    .from("users")
    .update(updateData)
    .eq("id", parsed.data.id);

  if (error) {
    return { success: false, message: `Gagal memperbarui data guru: ${error.message}` };
  }

  revalidatePath("/admin/guru");
  revalidatePath("/admin/kelompok");
  return { success: true, message: "Data Guru Tahfidz berhasil diperbarui." };
}

export async function deleteTeacherAction(payload: {
  id: string;
  adminPassword: string;
}): Promise<ActionResult> {
  const currentAdmin = await requireAdmin();

  const targetId = (payload.id ?? "").trim();
  const adminPassword = payload.adminPassword ?? "";

  if (!targetId) {
    return { success: false, message: "ID akun yang akan dihapus tidak valid." };
  }
  if (!adminPassword.trim()) {
    return {
      success: false,
      message: "Masukkan sandi Admin terlebih dahulu untuk konfirmasi hapus.",
    };
  }
  if (targetId === currentAdmin.id) {
    return {
      success: false,
      message: "Anda tidak dapat menghapus akun Admin yang sedang digunakan.",
    };
  }

  const admin = createAdminSupabaseClient();

  // Verifikasi sandi Admin yang sedang login
  const { data: adminRow } = await admin
    .from("users")
    .select("id, password_hash")
    .eq("id", currentAdmin.id)
    .single();

  const storedHash = (adminRow as { password_hash?: string | null } | null)
    ?.password_hash;
  if (!storedHash || !verifyPassword(adminPassword, storedHash)) {
    return {
      success: false,
      message: "Sandi Admin salah! Penghapusan akun dibatalkan.",
    };
  }

  // Lepaskan relasi pengajar dari kelompok agar data kelas & siswa tetap aman
  await admin
    .from("groups")
    .update({ teacher_id: null })
    .eq("teacher_id", targetId);

  const { error } = await admin.from("users").delete().eq("id", targetId);
  if (error) {
    return {
      success: false,
      message: `Gagal menghapus akun guru: ${error.message}`,
    };
  }

  revalidatePath("/admin/guru");
  revalidatePath("/admin/kelompok");
  return {
    success: true,
    message: "Akun Guru Tahfidz berhasil dihapus permanen.",
  };
}

// ---------------------------------------------------------------------------
// 3. MASTER DATA KELAS / KELOMPOK TAHFIDZ
// ---------------------------------------------------------------------------
export async function upsertGroupAction(payload: {
  id?: string;
  name: string;
  teacher_id: string | null;
  academic_year: string;
}): Promise<ActionResult> {
  await requireAdmin();

  const parsed = groupSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data kelas/kelompok tidak valid.",
    };
  }

  const admin = createAdminSupabaseClient();
  if (parsed.data.id) {
    const { error } = await admin
      .from("groups")
      .update({
        name: parsed.data.name,
        teacher_id: parsed.data.teacher_id || null,
        academic_year: parsed.data.academic_year,
      })
      .eq("id", parsed.data.id);

    if (error) {
      return { success: false, message: `Gagal memperbarui kelompok: ${error.message}` };
    }
  } else {
    const { error } = await admin.from("groups").insert({
      name: parsed.data.name,
      teacher_id: parsed.data.teacher_id || null,
      academic_year: parsed.data.academic_year,
    });

    if (error) {
      return { success: false, message: `Gagal menambah kelompok: ${error.message}` };
    }
  }

  revalidatePath("/admin/kelompok");
  revalidatePath("/admin/siswa");
  return { success: true, message: "Data Kelas/Kelompok berhasil disimpan." };
}

export async function deleteGroupAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const admin = createAdminSupabaseClient();
  const { error } = await admin.from("groups").delete().eq("id", id);
  if (error) {
    return { success: false, message: `Gagal menghapus kelompok: ${error.message}` };
  }
  revalidatePath("/admin/kelompok");
  revalidatePath("/admin/siswa");
  return { success: true, message: "Kelas/Kelompok berhasil dihapus." };
}

// ---------------------------------------------------------------------------
// 4. MASTER DATA SISWA & RESET PIN WALI
// ---------------------------------------------------------------------------
export async function createStudentAction(payload: {
  nis: string;
  full_name: string;
  gender: "L" | "P";
  parent_name: string;
  group_id: string | null;
  status: "active" | "graduated" | "inactive";
  photo_url?: string | null;
  photo_file_id?: string | null;
}): Promise<ActionResult<{ nis: string; fullName: string; pin: string }>> {
  await requireAdmin();

  const parsed = studentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data siswa tidak valid.",
    };
  }

  const plainPin = generatePin();
  const pinHash = hashPin(plainPin);

  const admin = createAdminSupabaseClient();

  // Validasi anti-NIS kembar (wajib unik untuk login Portal Orang Tua)
  const { data: existingStudents } = await admin
    .from("students")
    .select("id, nis, full_name");
  const duplicateNis = (
    (existingStudents ?? []) as { id: string; nis: string; full_name: string }[]
  ).find(
    (s) =>
      String(s.nis || "").trim().toLowerCase() ===
      parsed.data.nis.trim().toLowerCase()
  );
  if (duplicateNis) {
    return {
      success: false,
      message: `NIS "${parsed.data.nis}" sudah dipakai oleh siswa ${duplicateNis.full_name}. Gunakan NIS yang berbeda.`,
    };
  }

  const { error } = await admin.from("students").insert({
    nis: parsed.data.nis,
    pin_hash: pinHash,
    full_name: parsed.data.full_name,
    gender: parsed.data.gender,
    parent_name: parsed.data.parent_name,
    group_id: parsed.data.group_id || null,
    status: parsed.data.status,
    photo_url: payload.photo_url ?? null,
    photo_file_id: payload.photo_file_id ?? null,
  });

  if (error) {
    return {
      success: false,
      message: error.code === "23505"
        ? `NIS ${parsed.data.nis} sudah terdaftar pada siswa lain.`
        : `Gagal menambah siswa: ${error.message}`,
    };
  }

  revalidatePath("/admin/siswa");
  revalidatePath("/admin");
  return {
    success: true,
    message: "Siswa berhasil ditambahkan. Catat PIN awal untuk dibagikan ke orang tua.",
    data: { nis: parsed.data.nis, fullName: parsed.data.full_name, pin: plainPin },
  };
}

export async function updateStudentAction(payload: {
  id: string;
  nis: string;
  full_name: string;
  gender: "L" | "P";
  parent_name: string;
  group_id: string | null;
  status: "active" | "graduated" | "inactive";
  photo_url?: string | null;
  photo_file_id?: string | null;
}): Promise<ActionResult> {
  await requireAdmin();

  const parsed = studentSchema.safeParse(payload);
  if (!parsed.success || !parsed.data.id) {
    return {
      success: false,
      message: parsed.success ? "ID siswa wajib diisi." : (parsed.error.errors[0]?.message ?? "Data siswa tidak valid."),
    };
  }

  const admin = createAdminSupabaseClient();

  // Validasi anti-NIS kembar saat ubah data siswa
  const { data: existingStudents } = await admin
    .from("students")
    .select("id, nis, full_name");
  const duplicateNis = (
    (existingStudents ?? []) as { id: string; nis: string; full_name: string }[]
  ).find(
    (s) =>
      s.id !== parsed.data.id &&
      String(s.nis || "").trim().toLowerCase() ===
        parsed.data.nis.trim().toLowerCase()
  );
  if (duplicateNis) {
    return {
      success: false,
      message: `NIS "${parsed.data.nis}" sudah digunakan oleh siswa ${duplicateNis.full_name}. Gunakan NIS yang berbeda.`,
    };
  }

  const { error } = await admin
    .from("students")
    .update({
      nis: parsed.data.nis,
      full_name: parsed.data.full_name,
      gender: parsed.data.gender,
      parent_name: parsed.data.parent_name,
      group_id: parsed.data.group_id || null,
      status: parsed.data.status,
      photo_url: payload.photo_url ?? null,
      photo_file_id: payload.photo_file_id ?? null,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return {
      success: false,
      message: error.code === "23505"
        ? `NIS ${parsed.data.nis} sudah digunakan siswa lain.`
        : `Gagal memperbarui siswa: ${error.message}`,
    };
  }

  revalidatePath("/admin/siswa");
  return { success: true, message: "Data siswa berhasil diperbarui." };
}

export async function resetStudentPinAction(
  studentId: string
): Promise<ActionResult<{ nis: string; fullName: string; pin: string }>> {
  await requireAdmin();

  const admin = createAdminSupabaseClient();
  const { data: student, error: findErr } = await admin
    .from("students")
    .select("id, nis, full_name")
    .eq("id", studentId)
    .single();

  if (findErr || !student) {
    return { success: false, message: "Data siswa tidak ditemukan." };
  }

  const plainPin = generatePin();
  const pinHash = hashPin(plainPin);

  const { error } = await admin
    .from("students")
    .update({ pin_hash: pinHash })
    .eq("id", studentId);

  if (error) {
    return { success: false, message: `Gagal mereset PIN: ${error.message}` };
  }

  return {
    success: true,
    message: `PIN baru untuk ${student.full_name as string} berhasil dibuat.`,
    data: {
      nis: student.nis as string,
      fullName: student.full_name as string,
      pin: plainPin,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. KOREKSI SETORAN OLEH ADMIN
// ---------------------------------------------------------------------------
export async function adminUpdateLogAction(payload: {
  id: string;
  student_id: string;
  log_date: string;
  attendance_status: "hadir" | "izin" | "sakit" | "alpa";
  punctuality_status: "tepat_waktu" | "terlambat" | "tidak_setor" | "uzur";
  log_type: "ziyadah" | "murojaah" | null;
  juz: number | null;
  surah: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  target_met: boolean;
  score_fluency: number | null;
  score_tajwid: number | null;
  score_makhroj: number | null;
  notes: string | null;
}): Promise<ActionResult> {
  await requireAdmin();

  const parsed = memorizationLogSchema.safeParse(payload);
  if (!parsed.success || !parsed.data.id) {
    return {
      success: false,
      message: parsed.success ? "ID setoran tidak valid." : (parsed.error.errors[0]?.message ?? "Data setoran tidak valid."),
    };
  }

  const admin = createAdminSupabaseClient();
  const isAbsent = parsed.data.attendance_status !== "hadir";

  const { error } = await admin
    .from("memorization_logs")
    .update({
      log_date: parsed.data.log_date,
      attendance_status: parsed.data.attendance_status,
      punctuality_status: parsed.data.punctuality_status,
      log_type: isAbsent ? null : parsed.data.log_type ?? null,
      juz: isAbsent ? null : parsed.data.juz ?? null,
      surah: isAbsent ? null : parsed.data.surah || null,
      ayah_start: isAbsent ? null : parsed.data.ayah_start ?? null,
      ayah_end: isAbsent ? null : parsed.data.ayah_end ?? null,
      target_met: isAbsent ? false : parsed.data.target_met,
      score_fluency: isAbsent ? null : parsed.data.score_fluency ?? null,
      score_tajwid: isAbsent ? null : parsed.data.score_tajwid ?? null,
      score_makhroj: isAbsent ? null : parsed.data.score_makhroj ?? null,
      notes: parsed.data.notes || null,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return { success: false, message: `Gagal memperbarui setoran: ${error.message}` };
  }

  revalidatePath("/admin/setoran");
  return { success: true, message: "Catatan setoran berhasil diperbarui." };
}

export async function adminDeleteLogAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const admin = createAdminSupabaseClient();
  const { error } = await admin.from("memorization_logs").delete().eq("id", id);
  if (error) {
    return { success: false, message: `Gagal menghapus catatan: ${error.message}` };
  }
  revalidatePath("/admin/setoran");
  return { success: true, message: "Catatan setoran berhasil dihapus." };
}

// ---------------------------------------------------------------------------
// 6. APPROVAL & PENERBITAN e-SERTIFIKAT
// ---------------------------------------------------------------------------
export async function updateCertificateDraftAction(payload: {
  id: string;
  title: string;
  achievement_type: string;
  predicate_or_score: string;
  issued_date?: string;
  pdf_url?: string | null;
  pdf_file_id?: string | null;
}): Promise<ActionResult> {
  await requireAdmin();

  const parsed = certificateUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data sertifikat tidak valid.",
    };
  }

  const admin = createAdminSupabaseClient();
  const { data: existing } = await admin
    .from("certificates")
    .select("status")
    .eq("id", parsed.data.id)
    .single();

  if (!existing) {
    return { success: false, message: "Sertifikat tidak ditemukan." };
  }
  if (existing.status === "published") {
    return {
      success: false,
      message: "Sertifikat yang sudah Terbit tidak dapat diubah nomor seri atau datanya.",
    };
  }

  const updateFields: Record<string, unknown> = {
    title: parsed.data.title,
    achievement_type: parsed.data.achievement_type,
    predicate_or_score: parsed.data.predicate_or_score,
    issued_date: parsed.data.issued_date || null,
  };
  if (payload.pdf_url !== undefined) updateFields.pdf_url = payload.pdf_url;
  if (payload.pdf_file_id !== undefined)
    updateFields.pdf_file_id = payload.pdf_file_id;

  const { error } = await admin
    .from("certificates")
    .update(updateFields)
    .eq("id", parsed.data.id);

  if (error) {
    return { success: false, message: `Gagal memperbarui sertifikat: ${error.message}` };
  }

  revalidatePath("/admin/sertifikat");
  return { success: true, message: "Data pengajuan sertifikat berhasil diperbarui." };
}

export async function publishCertificateAction(id: string): Promise<ActionResult> {
  const staff = await requireAdmin();
  const admin = createAdminSupabaseClient();

  const { data: cert } = await admin
    .from("certificates")
    .select("id, status, certificate_number")
    .eq("id", id)
    .single();

  if (!cert) {
    return { success: false, message: "Sertifikat tidak ditemukan." };
  }

  if (cert.status === "published") {
    return { success: false, message: "Sertifikat ini sudah berstatus Terbit." };
  }

  // Generate nomor seri unik terkunci: CERT/AIJ/YYYY/XXXX
  const year = new Date().getFullYear();
  const { count } = await admin
    .from("certificates")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");

  const seq = String((count ?? 0) + 1).padStart(4, "0");
  const suffix = Math.floor(10 + Math.random() * 89);
  const certificateNumber = cert.certificate_number || `CERT/AIJ/${year}/${seq}-${suffix}`;

  const { error } = await admin
    .from("certificates")
    .update({
      certificate_number: certificateNumber,
      issued_date: getTodayIso(),
      status: "published",
      approved_by: staff.id,
    })
    .eq("id", id);

  if (error) {
    return { success: false, message: `Gagal menerbitkan sertifikat: ${error.message}` };
  }

  revalidatePath("/admin/sertifikat");
  revalidatePath("/admin");
  return {
    success: true,
    message: `Sertifikat berhasil diterbitkan dengan nomor seri ${certificateNumber}.`,
  };
}

export async function deleteCertificateAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const admin = createAdminSupabaseClient();

  const { data: cert } = await admin
    .from("certificates")
    .select("status")
    .eq("id", id)
    .single();

  if (cert?.status === "published") {
    return {
      success: false,
      message: "Sertifikat yang sudah Terbit tidak dapat dihapus.",
    };
  }

  const { error } = await admin.from("certificates").delete().eq("id", id);
  if (error) {
    return { success: false, message: `Gagal menghapus pengajuan: ${error.message}` };
  }

  revalidatePath("/admin/sertifikat");
  return { success: true, message: "Pengajuan sertifikat berhasil dihapus." };
}

// ---------------------------------------------------------------------------
// 7. GANTI PASSWORD AKUN STAFF
// ---------------------------------------------------------------------------
export async function changeOwnPasswordAction(payload: {
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const staff = await requireAdmin();

  const next = payload.newPassword.trim();
  if (next.length < 6) {
    return { success: false, message: "Password baru minimal 6 karakter." };
  }
  if (next !== payload.confirmPassword.trim()) {
    return {
      success: false,
      message: "Konfirmasi password baru tidak cocok.",
    };
  }

  const currentSess = await getStaffSession();
  const nextHash = hashPassword(next);
  const admin = createAdminSupabaseClient();
  const { error } = await admin
    .from("users")
    .update({
      password_hash: currentSess?.sid
        ? attachSidToCredential(nextHash, currentSess.sid)
        : nextHash,
    })
    .eq("id", staff.id);

  if (error) {
    return {
      success: false,
      message: `Gagal mengubah password: ${error.message}`,
    };
  }

  return { success: true, message: "Password akun berhasil diperbarui." };
}
