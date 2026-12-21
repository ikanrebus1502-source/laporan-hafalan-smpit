import { after, NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { patchMemoryRowImmediate } from "@/lib/gas-db";
import { parentLoginSchema } from "@/lib/validators";
import {
  clearParentSessionCookie,
  setParentSessionCookie,
  verifyPin,
} from "@/lib/auth/parent-session";
import {
  attachSidToCredential,
  clearStaffSessionCookie,
} from "@/lib/auth/staff-session";
import {
  checkLoginRateLimit,
  clearFailedLogin,
  recordFailedLogin,
} from "@/lib/auth/rate-limit";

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
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rateKey = `parent:${clientIp}:${nis}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Terlalu banyak percobaan PIN salah. Silakan tunggu ${Math.ceil(rate.retryAfterSeconds / 60)} menit.`,
        },
        { status: 429 }
      );
    }

    const admin = createAdminSupabaseClient();

    const { data: student, error } = await admin
      .from("students")
      .select("id, nis, pin_hash, full_name, status")
      .eq("nis", nis)
      .single();

    if (error || !student) {
      recordFailedLogin(rateKey);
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
      recordFailedLogin(rateKey);
      return NextResponse.json(
        {
          success: false,
          message:
            "NIS atau PIN tidak cocok. Silakan periksa kembali atau hubungi Admin SMPIT Amal Insani Jepara.",
        },
        { status: 401 }
      );
    }

    clearFailedLogin(rateKey);

    // 1 Akun = 1 Perangkat: simpan sid baru di background via after() agar masuk portal instan
    const sid = crypto.randomUUID();
    const nextPinHash = attachSidToCredential(String(student.pin_hash), sid);
    const studentId = student.id as string;

    patchMemoryRowImmediate("students", studentId, {
      pin_hash: nextPinHash,
    });
    after(async () => {
      try {
        await admin
          .from("students")
          .update({ pin_hash: nextPinHash })
          .eq("id", studentId);
      } catch (e) {
        console.error("[after parent sid sync]", e);
      }
    });

    // 1 Perangkat = 1 Akun: bersihkan sesi Guru/Admin jika ada di browser ini
    await clearStaffSessionCookie();
    await setParentSessionCookie(studentId, student.nis as string, sid);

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
