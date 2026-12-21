import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { parentLoginSchema } from "@/lib/validators";
import {
  clearParentSessionCookie,
  setParentSessionCookie,
  verifyPin,
} from "@/lib/auth/parent-session";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = parentLoginSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.errors[0]?.message ?? "Input tidak valid.";
      return NextResponse.json(
        { success: false, message: firstError },
        { status: 400 }
      );
    }

    const { nis, pin } = parsed.data;
    const admin = createAdminSupabaseClient();

    const { data: student, error } = await admin
      .from("students")
      .select("id, nis, pin_hash, full_name, status")
      .eq("nis", nis)
      .single();

    if (error || !student) {
      return NextResponse.json(
        {
          success: false,
          message:
            "NIS atau PIN tidak cocok. Silakan periksa kembali atau hubungi Admin SMPIT Amal Insani Jepara.",
        },
        { status: 401 }
      );
    }

    if (student.status === "inactive") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Akun siswa saat ini tidak aktif. Silakan hubungi Admin SMPIT Amal Insani Jepara.",
        },
        { status: 403 }
      );
    }

    const valid = verifyPin(pin, student.pin_hash as string);
    if (!valid) {
      return NextResponse.json(
        {
          success: false,
          message:
            "NIS atau PIN tidak cocok. Silakan periksa kembali atau hubungi Admin SMPIT Amal Insani Jepara.",
        },
        { status: 401 }
      );
    }

    await setParentSessionCookie(student.id as string, student.nis as string);

    return NextResponse.json({
      success: true,
      message: "Berhasil masuk ke Portal Orang Tua.",
    });
  } catch (err) {
    console.error("[POST /api/auth/parent]", err);
    const detail = err instanceof Error ? err.message : "";
    return NextResponse.json(
      {
        success: false,
        message: detail
          ? `Konfigurasi server belum lengkap: ${detail}`
          : "Terjadi kesalahan pada server. Silakan coba lagi beberapa saat.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  await clearParentSessionCookie();
  return NextResponse.json({ success: true, message: "Berhasil keluar." });
}
