-- ============================================================================
-- Aplikasi Laporan Hafalan Al-Qur'an SMPIT Amal Insani Jepara
-- Migrasi Awal Database + Storage + Row Level Security (RLS)
-- ============================================================================

-- Aktifkan ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABEL UTAMA
-- ----------------------------------------------------------------------------

-- Profil & Pengaturan Sekolah (1 baris utama untuk sekolah)
CREATE TABLE IF NOT EXISTS public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'SMPIT Amal Insani Jepara',
  address TEXT NOT NULL DEFAULT 'Jepara, Jawa Tengah',
  logo_url TEXT,
  leader_name TEXT NOT NULL DEFAULT 'Kepala Sekolah / Koordinator Tahfidz',
  signature_url TEXT,
  grading_mode TEXT NOT NULL DEFAULT 'numeric' CHECK (grading_mode IN ('numeric', 'predicate')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pengguna Staff (Admin & Guru Tahfidz) terhubung dengan auth.users
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'teacher')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Kelas / Kelompok Tahfidz
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  teacher_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  academic_year TEXT NOT NULL DEFAULT '2025/2026',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Data Siswa (Login Orang Tua menggunakan NIS + pin_hash)
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nis TEXT NOT NULL UNIQUE,
  pin_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'L' CHECK (gender IN ('L', 'P')),
  parent_name TEXT NOT NULL DEFAULT '',
  group_id UUID REFERENCES public.groups(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'graduated', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Catatan Setoran, Absensi, Ketekunan & Nilai Bacaan
CREATE TABLE IF NOT EXISTS public.memorization_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  attendance_status TEXT NOT NULL CHECK (attendance_status IN ('hadir', 'izin', 'sakit', 'alpa')),
  punctuality_status TEXT NOT NULL CHECK (punctuality_status IN ('tepat_waktu', 'terlambat', 'tidak_setor', 'uzur')),
  log_type TEXT CHECK (log_type IN ('ziyadah', 'murojaah')),
  juz INTEGER CHECK (juz >= 1 AND juz <= 30),
  surah TEXT,
  ayah_start INTEGER CHECK (ayah_start >= 1),
  ayah_end INTEGER CHECK (ayah_end >= 1),
  target_met BOOLEAN DEFAULT FALSE,
  score_fluency INTEGER CHECK (score_fluency >= 0 AND score_fluency <= 100),
  score_tajwid INTEGER CHECK (score_tajwid >= 0 AND score_tajwid <= 100),
  score_makhroj INTEGER CHECK (score_makhroj >= 0 AND score_makhroj <= 100),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_ayah_range CHECK (
    ayah_start IS NULL OR ayah_end IS NULL OR ayah_end >= ayah_start
  )
);

-- e-Sertifikat Tahfidz
CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_number TEXT UNIQUE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  achievement_type TEXT NOT NULL,
  predicate_or_score TEXT NOT NULL,
  issued_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'published')),
  requested_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  pdf_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. INDEX PERFORMA
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_groups_teacher_id ON public.groups(teacher_id);
CREATE INDEX IF NOT EXISTS idx_students_group_id ON public.students(group_id);
CREATE INDEX IF NOT EXISTS idx_students_nis ON public.students(nis);
CREATE INDEX IF NOT EXISTS idx_logs_student_date ON public.memorization_logs(student_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_logs_teacher_date ON public.memorization_logs(teacher_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_certs_student_status ON public.certificates(student_id, status);

-- ----------------------------------------------------------------------------
-- 3. DATA AWAL SEKOLAH
-- ----------------------------------------------------------------------------
INSERT INTO public.schools (name, address, leader_name, grading_mode)
SELECT
  'SMPIT Amal Insani Jepara',
  'Jl. KH. Moliki No. 3, Pengkol, Kec. Jepara, Kabupaten Jepara, Jawa Tengah',
  'Kepala SMPIT Amal Insani Jepara',
  'numeric'
WHERE NOT EXISTS (SELECT 1 FROM public.schools);

-- ----------------------------------------------------------------------------
-- 4. FUNGSI HELPER RLS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_teacher()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'teacher' AND is_active = TRUE
  );
$$;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- Catatan: Akses Orang Tua dilakukan melalui server route/action terotentikasi
-- dengan cookie HTTP-only bertanda tangan yang memfilter ketat by student_id.
-- Client anon TIDAK mendapat akses baca langsung ke tabel siswa/nilai/sertifikat.
-- ----------------------------------------------------------------------------

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memorization_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- SCHOOLS: Staff aktif boleh baca, hanya Admin boleh ubah
CREATE POLICY "schools_select_staff" ON public.schools
  FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_active_teacher());

CREATE POLICY "schools_modify_admin" ON public.schools
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- USERS: Admin kelola semua, Guru hanya baca profil sendiri
CREATE POLICY "users_select_own_or_admin" ON public.users
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "users_modify_admin" ON public.users
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- GROUPS: Admin kelola semua, Guru hanya baca kelompok yang diampunya
CREATE POLICY "groups_select_admin_or_own" ON public.groups
  FOR SELECT TO authenticated
  USING (public.is_admin() OR teacher_id = auth.uid());

CREATE POLICY "groups_modify_admin" ON public.groups
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- STUDENTS: Admin kelola semua, Guru hanya baca siswa di kelompoknya
CREATE POLICY "students_select_admin_or_teacher_group" ON public.students
  FOR SELECT TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = students.group_id AND g.teacher_id = auth.uid()
    )
  );

CREATE POLICY "students_modify_admin" ON public.students
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- MEMORIZATION_LOGS: Admin kelola semua, Guru hanya kelola siswa di kelompoknya
CREATE POLICY "logs_select_admin_or_teacher_group" ON public.memorization_logs
  FOR SELECT TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.groups g ON g.id = s.group_id
      WHERE s.id = memorization_logs.student_id AND g.teacher_id = auth.uid()
    )
  );

CREATE POLICY "logs_insert_admin_or_teacher_group" ON public.memorization_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.groups g ON g.id = s.group_id
      WHERE s.id = memorization_logs.student_id AND g.teacher_id = auth.uid()
    )
  );

CREATE POLICY "logs_update_admin_or_teacher_group" ON public.memorization_logs
  FOR UPDATE TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.groups g ON g.id = s.group_id
      WHERE s.id = memorization_logs.student_id AND g.teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.groups g ON g.id = s.group_id
      WHERE s.id = memorization_logs.student_id AND g.teacher_id = auth.uid()
    )
  );

CREATE POLICY "logs_delete_admin" ON public.memorization_logs
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- CERTIFICATES: Admin kelola semua; Guru baca & ajukan (pending/draft) untuk siswa kelompoknya
CREATE POLICY "certs_select_admin_or_teacher_group" ON public.certificates
  FOR SELECT TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.groups g ON g.id = s.group_id
      WHERE s.id = certificates.student_id AND g.teacher_id = auth.uid()
    )
  );

CREATE POLICY "certs_insert_teacher_pending" ON public.certificates
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin() OR (
      status IN ('draft', 'pending') AND EXISTS (
        SELECT 1 FROM public.students s
        JOIN public.groups g ON g.id = s.group_id
        WHERE s.id = certificates.student_id AND g.teacher_id = auth.uid()
      )
    )
  );

CREATE POLICY "certs_update_delete_admin" ON public.certificates
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. STORAGE BUCKETS
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('school-assets', 'school-assets', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('certificates', 'certificates', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Policy Storage: school-assets dapat dibaca publik (untuk logo & TTD di PDF/UI), hanya Admin yang unggah
CREATE POLICY "school_assets_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'school-assets');

CREATE POLICY "school_assets_admin_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'school-assets' AND public.is_admin());

CREATE POLICY "school_assets_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'school-assets' AND public.is_admin());

CREATE POLICY "school_assets_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'school-assets' AND public.is_admin());
