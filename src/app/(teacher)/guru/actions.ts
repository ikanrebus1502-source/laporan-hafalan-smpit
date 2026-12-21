"use server";

import { revalidatePath } from "next/cache";
import { requireTeacher } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  certificateRequestSchema,
  memorizationLogSchema,
} from "@/lib/validators";
import type { ActionResult } from "@/types";

async function assertTeacherOwnsStudent(
  teacherId: string,
  studentId: string
): Promise<boolean> {
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("students")
    .select("id, group:groups!inner(teacher_id)")
    .eq("id", studentId)
    .eq("group.teacher_id", teacherId)
    .single();
  return Boolean(data);
}

export async function saveTeacherLogAction(payload: {
  id?: string;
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
  const teacher = await requireTeacher();

  const parsed = memorizationLogSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data setoran tidak valid.",
    };
  }

  const owns = await assertTeacherOwnsStudent(teacher.id, parsed.data.student_id);
  if (!owns) {
    return {
      success: false,
      message: "Anda hanya dapat mencatat setoran untuk siswa di kelompok bimbingan Anda.",
    };
  }

  const admin = createAdminSupabaseClient();
  const isAbsent = parsed.data.attendance_status !== "hadir";
  const rowData = {
    student_id: parsed.data.student_id,
    teacher_id: teacher.id,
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
  };

  if (parsed.data.id) {
    const { error } = await admin
      .from("memorization_logs")
      .update(rowData)
      .eq("id", parsed.data.id);

    if (error) {
      return { success: false, message: `Gagal memperbarui setoran: ${error.message}` };
    }
  } else {
    const { error } = await admin.from("memorization_logs").insert(rowData);
    if (error) {
      return { success: false, message: `Gagal menyimpan setoran: ${error.message}` };
    }
  }

  revalidatePath("/guru");
  revalidatePath("/guru/riwayat");
  return {
    success: true,
    message: parsed.data.id
      ? "Catatan setoran berhasil diperbarui."
      : "Setoran & absensi berhasil disimpan dan langsung tampil di Portal Orang Tua.",
  };
}

export async function requestCertificateAction(payload: {
  student_id: string;
  title: string;
  achievement_type: string;
  predicate_or_score: string;
}): Promise<ActionResult> {
  const teacher = await requireTeacher();

  const parsed = certificateRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.errors[0]?.message ?? "Data pengajuan sertifikat tidak valid.",
    };
  }

  const owns = await assertTeacherOwnsStudent(teacher.id, parsed.data.student_id);
  if (!owns) {
    return {
      success: false,
      message: "Anda hanya dapat mengajukan sertifikat untuk siswa di kelompok Anda.",
    };
  }

  const admin = createAdminSupabaseClient();
  const { error } = await admin.from("certificates").insert({
    student_id: parsed.data.student_id,
    title: parsed.data.title,
    achievement_type: parsed.data.achievement_type,
    predicate_or_score: parsed.data.predicate_or_score,
    status: "pending",
    requested_by: teacher.id,
  });

  if (error) {
    return { success: false, message: `Gagal mengajukan sertifikat: ${error.message}` };
  }

  revalidatePath("/guru/sertifikat");
  revalidatePath("/admin/sertifikat");
  return {
    success: true,
    message:
      "Pengajuan e-Sertifikat berhasil dikirim ke Admin untuk ditinjau dan diterbitkan.",
  };
}
