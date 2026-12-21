import { after, NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { patchMemoryRowImmediate } from "@/lib/gas-db";
import { staffLoginSchema } from "@/lib/validators";
import {
  attachSidToCredential,
  hashPassword,
  setStaffSessionCookie,
  splitCredentialAndSid,
  verifyPassword,
} from "@/lib/auth/staff-session";
import { clearParentSessionCookie } from "@/lib/auth/parent-session";
import {
  checkLoginRateLimit,
  clearFailedLogin,
  recordFailedLogin,
} from "@/lib/auth/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = staffLoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.errors[0]?.message ?? "Username atau password tidak valid.",
        },
        { status: 400 }
      );
    }

    const usernameLower = parsed.data.username.toLowerCase();
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rateKey = `staff:${clientIp}:${usernameLower}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${Math.ceil(rate.retryAfterSeconds / 60)} menit.`,
        },
        { status: 429 }
      );
    }

    const admin = createAdminSupabaseClient();

    const { data: users } = await admin
      .from("users")
      .select("id, name, username, password_hash, role, is_active");

    const userList = (users ?? []) as unknown as {
      id: string;
      name: string;
      username: string;
      password_hash: string | null;
      role: "admin" | "teacher";
      is_active: boolean;
    }[];

    const matched = userList.find(
      (u) => String(u.username || "").toLowerCase() === usernameLower
    );

    if (!matched || !matched.password_hash) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        {
          success: false,
          message: "Username atau password salah. Silakan periksa kembali.",
        },
        { status: 401 }
      );
    }

    if (!matched.is_active) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun Anda sedang dinonaktifkan oleh Admin.",
        },
        { status: 403 }
      );
    }

    const ok = verifyPassword(parsed.data.password, matched.password_hash);
    if (!ok) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        {
          success: false,
          message: "Username atau password salah. Silakan periksa kembali.",
        },
        { status: 401 }
      );
    }

    clearFailedLogin(rateKey);

    // 1 Akun = 1 Perangkat: buat ID sesi unik baru (otomatis menggugurkan sesi di perangkat lain)
    const sid = crypto.randomUUID();
    const { baseHash } = splitCredentialAndSid(matched.password_hash);
    const normalizedBase = baseHash.startsWith("enc:")
      ? baseHash
      : hashPassword(parsed.data.password);
    const nextPasswordHash = attachSidToCredential(normalizedBase, sid);

    // Update memori instan & jalankan tulis Google Sheets di background via after()
    // agar user langsung masuk ke portal tanpa menunggu penulisan Sheets (~2 detik lebih cepat!)
    patchMemoryRowImmediate("users", matched.id, {
      password_hash: nextPasswordHash,
    });
    after(async () => {
      try {
        await admin
          .from("users")
          .update({ password_hash: nextPasswordHash })
          .eq("id", matched.id);
      } catch (e) {
        console.error("[after staff sid sync]", e);
      }
    });

    // 1 Perangkat = 1 Akun: bersihkan sesi Orang Tua jika ada di browser ini
    await clearParentSessionCookie();
    await setStaffSessionCookie(matched.id, matched.username, matched.role, sid);

    return NextResponse.json({
      success: true,
      role: matched.role,
      redirectTo: matched.role === "admin" ? "/admin" : "/guru",
    });
  } catch (err) {
    console.error("[POST /api/auth/staff]", err);
    const detail = err instanceof Error ? err.message : "";
    return NextResponse.json(
      {
        success: false,
        message: detail
          ? `Gagal memeriksa akun: ${detail}`
          : "Terjadi kesalahan saat memeriksa akun. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
