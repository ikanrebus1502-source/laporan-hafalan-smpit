import React, { Suspense } from "react";
import { getSchoolSettings } from "@/lib/auth/guards";
import { LoginClient } from "./LoginClient";

// ISR 5 menit: halaman /login langsung disajikan dari Edge CDN Vercel (< 80ms)
export const revalidate = 300;

export default async function LoginPage() {
  const school = await getSchoolSettings();
  const isLocalPreview =
    !process.env.GAS_WEBAPP_URL && !process.env.SUPABASE_SERVICE_ROLE_KEY;

  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#101645] flex items-center justify-center text-sm text-indigo-200">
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
