import { NextResponse } from "next/server";
import { clearParentSessionCookie } from "@/lib/auth/parent-session";
import { clearStaffSessionCookie } from "@/lib/auth/staff-session";

export async function POST() {
  try {
    await clearStaffSessionCookie();
    await clearParentSessionCookie();
    return NextResponse.json({ success: true, message: "Berhasil keluar." });
  } catch {
    return NextResponse.json(
      { success: false, message: "Gagal keluar dari sesi." },
      { status: 500 }
    );
  }
}
