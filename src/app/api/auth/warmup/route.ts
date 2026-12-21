import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

/**
 * Pre-warm snapshot database di belakang layar saat user membuka halaman /login
 * dan sedang mengetik username/NIS, sehingga saat tombol Masuk diklik, verifikasi
 * & render dashboard selesai instan (< 0.4 detik) dari cache hangat.
 */
export async function GET() {
  try {
    const admin = createAdminSupabaseClient();
    await admin.from("schools").select("id").limit(1);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
