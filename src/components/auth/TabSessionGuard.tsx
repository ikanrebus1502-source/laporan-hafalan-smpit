"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

export type TabAuthRole = "admin" | "teacher" | "parent";

export const TAB_AUTH_STORAGE_KEY = "aij_tab_auth_role";

export function setTabAuthRole(role: TabAuthRole) {
  try {
    window.sessionStorage.setItem(TAB_AUTH_STORAGE_KEY, role);
  } catch {
    // Abaikan jika storage diblokir browser
  }
}

export function clearTabAuthRole() {
  try {
    window.sessionStorage.removeItem(TAB_AUTH_STORAGE_KEY);
  } catch {
    // Abaikan
  }
}

/**
 * Per-Tab Session Guard:
 * Cookie sesi HTTP dibagikan antar-tab di browser yang sama, sedangkan sessionStorage
 * terisolasi ketat per tab. Guard ini memastikan link privat (/admin, /guru, /wali)
 * yang disalin lalu ditempel di tab baru akan langsung diblokir dan diminta login ulang.
 */
export function TabSessionGuard({
  expectedRole,
  children,
}: {
  expectedRole: TabAuthRole;
  children: React.ReactNode;
}) {
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let tabRole: string | null = null;
    try {
      tabRole = window.sessionStorage.getItem(TAB_AUTH_STORAGE_KEY);
    } catch {
      tabRole = null;
    }

    if (tabRole === expectedRole) {
      setAuthorized(true);
      return;
    }

    const tabParam = expectedRole === "parent" ? "wali" : "staff";
    window.location.replace(`/login?tab=${tabParam}&reason=new_tab`);
  }, [expectedRole]);

  if (!authorized) {
    return (
      <div
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#101645] text-white px-6"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-12 w-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
            <ShieldCheck className="h-6 w-6 text-amber-400 animate-pulse" />
          </div>
          <p className="text-sm font-semibold tracking-tight text-indigo-100">
            Memverifikasi keamanan sesi...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
