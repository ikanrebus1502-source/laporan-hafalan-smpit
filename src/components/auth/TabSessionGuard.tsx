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
 * Per-Tab & Single-Device Session Guard:
 * 1) Menolak link privat yang disalin lalu dibuka di tab baru (sessionStorage per tab).
 * 2) Memantau sesi aktif (1 Akun = 1 Perangkat): jika akun yang sama login di HP/laptop lain,
 *    perangkat lama otomatis dikeluarkan ke /login dalam beberapa detik.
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

    const tabParam = expectedRole === "parent" ? "wali" : "staff";

    if (tabRole !== expectedRole) {
      window.location.replace(`/login?tab=${tabParam}&reason=new_tab`);
      return;
    }

    setAuthorized(true);

    let cancelled = false;
    const roleQuery = expectedRole === "parent" ? "parent" : "staff";

    async function verifySingleDeviceSession() {
      if (cancelled || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/auth/session?role=${roleQuery}`, {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          active: boolean;
          reason?: string;
        };
        if (!cancelled && !json.active) {
          clearTabAuthRole();
          window.location.replace(
            `/login?tab=${tabParam}&reason=${json.reason === "other_device" ? "other_device" : "expired"}`
          );
        }
      } catch {
        // Abaikan gangguan jaringan sementara
      }
    }

    const intervalId = window.setInterval(verifySingleDeviceSession, 15_000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void verifySingleDeviceSession();
      }
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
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
