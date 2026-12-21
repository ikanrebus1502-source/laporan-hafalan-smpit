export type GradingMode = "numeric" | "predicate";
export type UserRole = "admin" | "teacher";
export type Gender = "L" | "P";
export type StudentStatus = "active" | "graduated" | "inactive";
export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";
export type PunctualityStatus = "tepat_waktu" | "terlambat" | "tidak_setor" | "uzur";
export type LogType = "ziyadah" | "murojaah";
export type CertificateStatus = "draft" | "pending" | "published";

export interface School {
  id: string;
  name: string;
  address: string;
  logo_url: string | null;
  logo_file_id?: string | null;
  leader_name: string;
  signature_url: string | null;
  signature_file_id?: string | null;
  coordinator_name?: string | null;
  coordinator_signature_url?: string | null;
  coordinator_signature_file_id?: string | null;
  banner_url?: string | null;
  banner_file_id?: string | null;
  grading_mode: GradingMode;
  updated_at: string;
}

export interface StaffUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  is_active: boolean;
  avatar_url?: string | null;
  avatar_file_id?: string | null;
  visible_password?: string | null;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  teacher_id: string | null;
  academic_year: string;
  created_at?: string;
  teacher?: Pick<StaffUser, "id" | "name" | "username"> | null;
}

export interface Student {
  id: string;
  nis: string;
  full_name: string;
  gender: Gender;
  parent_name: string;
  group_id: string | null;
  status: StudentStatus;
  photo_url?: string | null;
  photo_file_id?: string | null;
  created_at?: string;
  group?: {
    id: string;
    name: string;
    academic_year: string;
    teacher_id: string | null;
    teacher?: { id: string; name: string } | null;
  } | null;
}

export interface MemorizationLog {
  id: string;
  student_id: string;
  teacher_id: string | null;
  log_date: string;
  attendance_status: AttendanceStatus;
  punctuality_status: PunctualityStatus;
  log_type: LogType | null;
  juz: number | null;
  surah: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  target_met: boolean;
  score_fluency: number | null;
  score_tajwid: number | null;
  score_makhroj: number | null;
  notes: string | null;
  created_at: string;
  student?: {
    id: string;
    nis: string;
    full_name: string;
    group_id: string | null;
    group?: { id: string; name: string } | null;
  } | null;
  teacher?: { id: string; name: string } | null;
}

export interface Certificate {
  id: string;
  certificate_number: string | null;
  student_id: string;
  title: string;
  achievement_type: string;
  predicate_or_score: string;
  issued_date: string | null;
  status: CertificateStatus;
  requested_by?: string | null;
  approved_by: string | null;
  pdf_url: string | null;
  pdf_file_id?: string | null;
  created_at: string;
  student?: {
    id: string;
    nis: string;
    full_name: string;
    group?: { id: string; name: string } | null;
  } | null;
}

export interface ParentSessionPayload {
  studentId: string;
  nis: string;
  sid?: string;
  iat?: number;
  exp: number;
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}
