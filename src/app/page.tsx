import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/lib/auth/guards";
import { getParentSession } from "@/lib/auth/parent-session";

export default async function HomePage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect(staff.role === "admin" ? "/admin" : "/guru");
  }

  const parent = await getParentSession();
  if (parent) {
    redirect("/wali");
  }

  redirect("/login");
}
