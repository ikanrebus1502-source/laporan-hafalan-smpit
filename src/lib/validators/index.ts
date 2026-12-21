import { z } from "zod";

export const staffLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(50, "Username maksimal 50 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, atau garis bawah."
    ),
  password: z.string().min(6, "Password minimal 6 karakter."),
});

export const parentLoginSchema = z.object({
  nis: z.string().trim().min(3, "NIS wajib diisi (minimal 3 karakter)."),
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN harus terdiri dari 6 digit angka."),
});

export const schoolSettingsSchema = z.object({
  name: z.string().trim().min(3, "Nama sekolah minimal 3 karakter.").max(150),
  address: z.string().trim().min(5, "Alamat sekolah minimal 5 karakter.").max(300),
  leader_name: z
    .string()
    .trim()
    .min(3, "Nama kepala sekolah/koordinator wajib diisi.")
    .max(120),
  grading_mode: z.enum(["numeric", "predicate"], {
    errorMap: () => ({ message: "Pilih skala nilai angka atau predikat." }),
  }),
});

export const teacherCreateSchema = z.object({
  name: z.string().trim().min(3, "Nama Guru Tahfidz minimal 3 karakter.").max(120),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(50, "Username maksimal 50 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, atau garis bawah."
    ),
  password: z.string().min(6, "Password minimal 6 karakter.").max(72),
  role: z.enum(["admin", "teacher"]).default("teacher"),
});

export const teacherUpdateSchema = z.object({
  id: z.string().uuid("ID guru tidak valid."),
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(120),
  role: z.enum(["admin", "teacher"]),
  is_active: z.boolean(),
  password: z
    .string()
    .trim()
    .refine((val) => val.length === 0 || (val.length >= 6 && val.length <= 72), {
      message: "Password minimal 6 karakter (atau kosongkan jika tidak diubah).",
    })
    .optional(),
});

export const groupSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Nama Kelas/Kelompok minimal 2 karakter.").max(80),
  teacher_id: z.string().uuid("Pilih Guru Tahfidz yang valid.").nullable().optional(),
  academic_year: z
    .string()
    .trim()
    .min(4, "Tahun ajaran wajib diisi (mis. 2025/2026).")
    .max(20),
});

export const studentSchema = z.object({
  id: z.string().uuid().optional(),
  nis: z
    .string()
    .trim()
    .min(3, "NIS minimal 3 karakter.")
    .max(30, "NIS maksimal 30 karakter.")
    .regex(/^[A-Za-z0-9.-]+$/, "NIS hanya boleh berisi huruf, angka, titik, atau tanda hubung."),
  full_name: z.string().trim().min(2, "Nama lengkap siswa wajib diisi.").max(120),
  gender: z.enum(["L", "P"], {
    errorMap: () => ({ message: "Jenis kelamin harus L atau P." }),
  }),
  parent_name: z.string().trim().max(120).optional().default(""),
  group_id: z.string().uuid("Kelas/Kelompok tidak valid.").nullable().optional(),
  status: z.enum(["active", "graduated", "inactive"]).default("active"),
});

export const memorizationLogSchema = z
  .object({
    id: z.string().uuid().optional(),
    student_id: z.string().uuid("Pilih siswa terlebih dahulu."),
    log_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)."),
    attendance_status: z.enum(["hadir", "izin", "sakit", "alpa"], {
      errorMap: () => ({ message: "Pilih status kehadiran." }),
    }),
    punctuality_status: z.enum(
      ["tepat_waktu", "terlambat", "tidak_setor", "uzur"],
      {
        errorMap: () => ({ message: "Pilih status ketekunan setor." }),
      }
    ),
    log_type: z.enum(["ziyadah", "murojaah"]).nullable().optional(),
    juz: z.coerce.number().int().min(1).max(30).nullable().optional(),
    surah: z.string().trim().max(80).nullable().optional(),
    ayah_start: z.coerce.number().int().min(1).nullable().optional(),
    ayah_end: z.coerce.number().int().min(1).nullable().optional(),
    target_met: z.boolean().default(false),
    score_fluency: z.coerce.number().int().min(0).max(100).nullable().optional(),
    score_tajwid: z.coerce.number().int().min(0).max(100).nullable().optional(),
    score_makhroj: z.coerce.number().int().min(0).max(100).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.ayah_start !== null &&
      data.ayah_start !== undefined &&
      data.ayah_end !== null &&
      data.ayah_end !== undefined &&
      data.ayah_end < data.ayah_start
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ayah_end"],
        message: "Ayat akhir tidak boleh lebih kecil dari ayat awal.",
      });
    }

    // Jika hadir dan setor (bukan tidak_setor/uzur), wajib isi jenis setoran & surat
    if (
      data.attendance_status === "hadir" &&
      data.punctuality_status !== "tidak_setor" &&
      data.punctuality_status !== "uzur"
    ) {
      if (!data.log_type) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["log_type"],
          message: "Pilih jenis setoran (Ziyadah atau Muroja'ah).",
        });
      }
      if (!data.juz) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["juz"],
          message: "Pilih Juz (1–30).",
        });
      }
      if (!data.surah) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["surah"],
          message: "Pilih atau isi nama surat.",
        });
      }
    }
  });

export const certificateRequestSchema = z.object({
  student_id: z.string().uuid("Pilih siswa terlebih dahulu."),
  title: z.string().trim().min(5, "Judul sertifikat minimal 5 karakter.").max(160),
  achievement_type: z
    .string()
    .trim()
    .min(3, "Jenis capaian wajib diisi.")
    .max(100),
  predicate_or_score: z
    .string()
    .trim()
    .min(1, "Predikat atau nilai akhir wajib diisi.")
    .max(60),
});

export const certificateUpdateSchema = z.object({
  id: z.string().uuid("ID sertifikat tidak valid."),
  title: z.string().trim().min(5, "Judul sertifikat minimal 5 karakter.").max(160),
  achievement_type: z.string().trim().min(3, "Jenis capaian wajib diisi.").max(100),
  predicate_or_score: z.string().trim().min(1, "Predikat atau nilai wajib diisi.").max(60),
  issued_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal terbit tidak valid.")
    .optional(),
});

export const importStudentRowSchema = z.object({
  nis: z
    .string()
    .trim()
    .min(3, "NIS minimal 3 karakter")
    .max(30, "NIS maksimal 30 karakter")
    .regex(/^[A-Za-z0-9.-]+$/, "Format NIS tidak valid"),
  full_name: z.string().trim().min(2, "Nama lengkap siswa wajib diisi"),
  gender: z.enum(["L", "P"], {
    errorMap: () => ({ message: "Jenis kelamin harus L atau P" }),
  }),
  parent_name: z.string().trim().optional().default(""),
  group_name: z.string().trim().optional().default(""),
});
