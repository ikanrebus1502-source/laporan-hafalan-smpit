import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/staff-session";
import { getParentSession } from "@/lib/auth/parent-session";

/**
 * Redirect instan (< 20ms) murni berdasarkan verifikasi HMAC cookie tanpa query DB.
 */
export default async function HomePage() {
  const staff = await getStaffSession();
  if (staff) {
    redirect(staff.role === "admin" ? "/admin" : "/guru");
  }

  const parent = await getParentSession();
  if (parent) {
    redirect("/wali");
  }

  redirect("/login");
}
