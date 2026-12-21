import React, { Suspense } from "react";
import { getSchoolSettings } from "@/lib/auth/guards";
import { LoginClient } from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const school = await getSchoolSettings();

  const isLocalPreview =
    !process.env.GAS_WEBAPP_URL && !process.env.SUPABASE_SERVICE_ROLE_KEY;

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F3F6FC] flex items-center justify-center text-sm text-slate-500">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginClient
        schoolName={school.name}
        logoUrl={school.logo_url || "/logo-smpit.jpg"}
        bannerUrl={school.banner_url ?? null}
        isLocalPreview={isLocalPreview}
      />
    </Suspense>
  );
}
