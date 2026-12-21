import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isDemoMode } from "@/lib/demo-db";

const DEMO_STAFF_COOKIE = "aij_demo_staff";

export async function POST(request: NextRequest) {
  if (!isDemoMode()) {
    return NextResponse.json(
      { success: false, message: "Mode demo tidak aktif." },
      { status: 404 }
    );
  }

  const body = (await request.json()) as { email?: string; password?: string };
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  let role: "admin" | "teacher" | null = null;
  if (email === "admin@smpitamalinsani.sch.id" && password === "admin123") {
    role = "admin";
  } else if (email === "guru@smpitamalinsani.sch.id" && password === "guru123") {
    role = "teacher";
  }

  if (!role) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Email atau password demo tidak cocok. Gunakan admin@smpitamalinsani.sch.id (admin123) atau guru@smpitamalinsani.sch.id (guru123).",
      },
      { status: 401 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(DEMO_STAFF_COOKIE, role, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return NextResponse.json({
    success: true,
    role,
    redirectTo: role === "admin" ? "/admin" : "/guru",
  });
}
