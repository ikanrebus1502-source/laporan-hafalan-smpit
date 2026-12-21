import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  clearStaffSessionCookie,
  extractSidFromCredential,
  getStaffSession,
} from "@/lib/auth/staff-session";
import {
  clearParentSessionCookie,
  getParentSession,
} from "@/lib/auth/parent-session";

function isFreshlyMinted(iat?: number): boolean {
  if (typeof iat !== "number") return false;
  const age = Math.floor(Date.now() / 1000) - iat;
  return age >= -5 && age <= 12;
}

export async function GET(request: NextRequest) {
  const roleParam = request.nextUrl.searchParams.get("role");
  const admin = createAdminSupabaseClient();

  if (roleParam === "parent") {
    const parentSession = await getParentSession();
    if (!parentSession || !parentSession.sid) {
      await clearParentSessionCookie();
      return NextResponse.json({ active: false, reason: "expired" });
    }

    const { data: student } = await admin
      .from("students")
      .select("id, status, pin_hash")
      .eq("id", parentSession.studentId)
      .single();

    const activeSid = extractSidFromCredential(
      (student as { pin_hash?: string | null } | null)?.pin_hash
    );

    if (
      !student ||
      student.status === "inactive" ||
      (!isFreshlyMinted(parentSession.iat) &&
        (!activeSid || activeSid !== parentSession.sid))
    ) {
      await clearParentSessionCookie();
      return NextResponse.json({ active: false, reason: "other_device" });
    }

    return NextResponse.json({ active: true });
  }

  // Staff (admin / teacher)
  const staffSession = await getStaffSession();
  if (!staffSession || !staffSession.sid) {
    await clearStaffSessionCookie();
    return NextResponse.json({ active: false, reason: "expired" });
  }

  const { data: user } = await admin
    .from("users")
    .select("id, is_active, password_hash")
    .eq("id", staffSession.userId)
    .single();

  const activeSid = extractSidFromCredential(
    (user as { password_hash?: string | null } | null)?.password_hash
  );

  if (
    !user ||
    !user.is_active ||
    (!isFreshlyMinted(staffSession.iat) &&
      (!activeSid || activeSid !== staffSession.sid))
  ) {
    await clearStaffSessionCookie();
    return NextResponse.json({ active: false, reason: "other_device" });
  }

  return NextResponse.json({ active: true });
}
