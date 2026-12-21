import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentStaff } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generatePin, hashPin } from "@/lib/auth/parent-session";
import { uploadToDriveOrLocal } from "@/lib/gas-drive";
import { importStudentRowSchema } from "@/lib/validators";

interface ImportErrorRow {
  row: number;
  nis: string;
  reason: string;
}

interface CreatedCredential {
  nis: string;
  full_name: string;
  group_name: string;
  pin: string;
}

export async function GET() {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "admin") {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  // Unduh template Excel untuk impor siswa
  const sampleRows = [
    {
      NIS: "2025001",
      NAMA_LENGKAP: "Muhammad Zaki Pratama",
      JENIS_KELAMIN: "L",
      NAMA_ORANG_TUA: "Bpk. Hendra Pratama",
      KELAS_KELOMPOK: "VII-A",
    },
    {
      NIS: "2025002",
      NAMA_LENGKAP: "Aisyah Rahmawati",
      JENIS_KELAMIN: "P",
      NAMA_ORANG_TUA: "Ibu Siti Aminah",
      KELAS_KELOMPOK: "VII-A",
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, "Template_Siswa");
  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="template-impor-siswa-smpit-aij.xlsx"',
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff || staff.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Hanya Admin yang dapat mengimpor data siswa." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "Pilih file Excel (.xlsx) atau CSV terlebih dahulu." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, message: "Ukuran file maksimal 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json(
        { success: false, message: "File tidak memiliki lembar kerja (sheet)." },
        { status: 400 }
      );
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });

    if (rawRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "File kosong. Isi minimal 1 baris data siswa." },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();

    // Ambil daftar NIS existing & daftar kelompok existing
    const [{ data: existingStudents }, { data: existingGroups }] =
      await Promise.all([
        admin.from("students").select("nis"),
        admin.from("groups").select("id, name"),
      ]);

    const existingNisSet = new Set(
      (existingStudents ?? []).map((s) => String(s.nis).trim().toLowerCase())
    );
    const groupMap = new Map(
      (existingGroups ?? []).map((g) => [
        String(g.name).trim().toLowerCase(),
        g.id as string,
      ])
    );

    const seenInFile = new Set<string>();
    const errors: ImportErrorRow[] = [];
    const created: CreatedCredential[] = [];
    const toInsert: {
      nis: string;
      pin_hash: string;
      full_name: string;
      gender: "L" | "P";
      parent_name: string;
      group_id: string | null;
      status: "active";
    }[] = [];

    for (let i = 0; i < rawRows.length; i++) {
      const rowNum = i + 2; // Baris 1 adalah header
      const raw = rawRows[i];

      const getVal = (...keys: string[]): string => {
        for (const k of keys) {
          const foundKey = Object.keys(raw).find(
            (rk) => rk.trim().toLowerCase() === k.toLowerCase()
          );
          if (foundKey !== undefined && raw[foundKey] !== undefined) {
            return String(raw[foundKey]).trim();
          }
        }
        return "";
      };

      const nis = getVal("NIS", "nis");
      const fullName = getVal("NAMA_LENGKAP", "nama_lengkap", "nama", "full_name");
      const genderRaw = getVal("JENIS_KELAMIN", "jenis_kelamin", "gender", "jk").toUpperCase();
      const parentName = getVal("NAMA_ORANG_TUA", "nama_orang_tua", "parent_name", "wali");
      const groupName = getVal("KELAS_KELOMPOK", "kelas_kelompok", "kelas", "kelompok", "group");

      const parsed = importStudentRowSchema.safeParse({
        nis,
        full_name: fullName,
        gender: genderRaw === "LAKI-LAKI" ? "L" : genderRaw === "PEREMPUAN" ? "P" : genderRaw,
        parent_name: parentName,
        group_name: groupName,
      });

      if (!parsed.success) {
        errors.push({
          row: rowNum,
          nis: nis || "-",
          reason: parsed.error.errors.map((e) => e.message).join("; "),
        });
        continue;
      }

      const nisKey = parsed.data.nis.toLowerCase();
      if (existingNisSet.has(nisKey)) {
        errors.push({
          row: rowNum,
          nis: parsed.data.nis,
          reason: "NIS sudah terdaftar di database",
        });
        continue;
      }

      if (seenInFile.has(nisKey)) {
        errors.push({
          row: rowNum,
          nis: parsed.data.nis,
          reason: "NIS duplikat di dalam file impor",
        });
        continue;
      }

      seenInFile.add(nisKey);

      let groupId: string | null = null;
      if (parsed.data.group_name) {
        const gKey = parsed.data.group_name.toLowerCase();
        groupId = groupMap.get(gKey) ?? null;
      }

      const plainPin = generatePin();
      toInsert.push({
        nis: parsed.data.nis,
        pin_hash: hashPin(plainPin),
        full_name: parsed.data.full_name,
        gender: parsed.data.gender,
        parent_name: parsed.data.parent_name,
        group_id: groupId,
        status: "active",
      });

      created.push({
        nis: parsed.data.nis,
        full_name: parsed.data.full_name,
        group_name: parsed.data.group_name || "-",
        pin: plainPin,
      });
    }

    if (toInsert.length > 0) {
      const { error: insertErr } = await admin.from("students").insert(toInsert);
      if (insertErr) {
        return NextResponse.json(
          {
            success: false,
            message: `Gagal menyimpan data impor: ${insertErr.message}`,
          },
          { status: 500 }
        );
      }

      // Arsipkan file impor Excel/CSV ke Google Drive (Dokumen/Impor-Siswa/YYYY-MM) jika GAS aktif
      if (process.env.GAS_WEBAPP_URL) {
        try {
          await uploadToDriveOrLocal({
            buffer,
            fileName: file.name,
            mimeType:
              file.type ||
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            category: "import_students",
          });
        } catch {
          // Arsip bersifat non-blocking agar impor siswa tetap berhasil
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Impor selesai: ${created.length} siswa berhasil disimpan, ${errors.length} baris ditolak.`,
      created,
      errors,
    });
  } catch (err) {
    console.error("[POST /api/import/students]", err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal memproses file impor. Pastikan format Excel/CSV sesuai template.",
      },
      { status: 500 }
    );
  }
}
