"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Home,
  LogOut,
  PlusCircle,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";
import { clearTabAuthRole } from "@/components/auth/TabSessionGuard";
import { BackgroundPrefetcher } from "@/components/providers/BackgroundPrefetcher";

interface MobileShellProps {
  role: "teacher" | "parent";
  title: string;
  subtitle: string;
  logoUrl?: string;
  children: React.ReactNode;
}

const teacherNav = [
  { href: "/guru", label: "Beranda", icon: Home, exact: true },
  { href: "/guru/absensi", label: "Absensi", icon: CalendarCheck },
  { href: "/guru/input", label: "Input", icon: PlusCircle },
  { href: "/guru/kelompok", label: "Kelompok", icon: Users },
  { href: "/guru/sertifikat", label: "Sertifikat", icon: Award },
];

const parentNav = [
  { href: "/wali", label: "Ringkasan", icon: Home, exact: true },
  { href: "/wali/riwayat", label: "Riwayat", icon: BookOpen },
  { href: "/wali/absensi", label: "Absensi", icon: CalendarCheck },
  { href: "/wali/sertifikat", label: "Sertifikat", icon: Award },
];

const teacherRoutes = [
  "/guru",
  "/guru/absensi",
  "/guru/kelompok",
  "/guru/input",
  "/guru/riwayat",
  "/guru/sertifikat",
] as const;

const parentRoutes = [
  "/wali",
  "/wali/riwayat",
  "/wali/absensi",
  "/wali/sertifikat",
] as const;

/**
 * Auto-Morph Adaptive Shell:
 * - Mobile & iPad Portrait (< 1024px): Top Bar + Bottom Nav ramah ibu jari
 * - iPad Landscape & Desktop (>= 1024px): Top Nav Inline + Container Lebar (max-w-6xl)
 */
export function MobileShell({
  role,
  title,
  subtitle,
  logoUrl = "/logo-smpit.jpg",
  children,
}: MobileShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { startProgress, showAuthLoader, hideAuthLoader } = useUiFeedback();

  const items = role === "teacher" ? teacherNav : parentNav;

  function handleNavClick(href: string) {
    if (pathname !== href) {
      startProgress();
    }
  }

  async function handleLogout() {
    showAuthLoader("Mengakhiri sesi...", logoUrl);
    clearTabAuthRole();
    try {
      if (role === "parent") {
        await fetch("/api/auth/parent", { method: "DELETE" });
        router.push("/login?tab=wali");
      } else {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
      }
      router.refresh();
    } catch {
      hideAuthLoader();
    }
  }

  return (
    <div className="min-h-dvh bg-[#F3F6FC] flex flex-col">
      <BackgroundPrefetcher
        routes={role === "teacher" ? teacherRoutes : parentRoutes}
      />
      {/* Adaptive Top Bar (Royal Navy) */}
      <header className="sticky top-0 z-30 bg-[#1D267D] text-white shadow-sm pt-safe">
        <div className="max-w-3xl lg:max-w-6xl mx-auto px-3.5 sm:px-5 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-white p-0.5 shrink-0 overflow-hidden shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt="Logo Sekolah"
                className="h-full w-full object-contain rounded-full"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-indigo-200 truncate">{subtitle}</p>
              <h1 className="text-sm sm:text-base font-bold truncate">
                {title}
              </h1>
            </div>
          </div>

          {/* Inline Desktop/iPad Landscape Navigation (>= 1024px) */}
          <nav className="hidden lg:flex items-center gap-1.5 bg-white/10 rounded-2xl p-1">
            {items.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => handleNavClick(item.href)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-3.5 min-h-[40px] text-sm font-semibold transition-all",
                    active
                      ? "bg-white text-[#1D267D] shadow-xs"
                      : "text-indigo-100 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {role === "teacher" ? (
              <Link
                href="/guru/riwayat"
                prefetch
                onClick={() => handleNavClick("/guru/riwayat")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3.5 min-h-[40px] text-sm font-semibold transition-all",
                  pathname.startsWith("/guru/riwayat")
                    ? "bg-white text-[#1D267D] shadow-xs"
                    : "text-indigo-100 hover:bg-white/10 hover:text-white"
                )}
              >
                <ClipboardList className="h-4 w-4" />
                <span>Riwayat</span>
              </Link>
            ) : null}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            {role === "teacher" ? (
              <Link
                href="/guru/riwayat"
                prefetch
                onClick={() => handleNavClick("/guru/riwayat")}
                aria-label="Riwayat & Rekap"
                className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Riwayat Setoran & Rekap"
              >
                <ClipboardList className="h-5 w-5" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="min-h-[44px] px-3 inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors cursor-pointer"
              title="Keluar"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-3xl lg:max-w-6xl mx-auto px-3.5 sm:px-5 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-10">
        {children}
      </main>

      {/* Bottom Navigation Bar (Mobile & iPad Portrait < 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#E4EAF6] pb-safe shadow-[0_-4px_16px_rgba(29,38,125,0.06)]">
        <div className="max-w-3xl mx-auto grid grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                onClick={() => handleNavClick(item.href)}
                className={cn(
                  "flex flex-col items-center justify-center min-h-[58px] py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "text-[#1D267D]"
                    : "text-slate-400 hover:text-slate-700"
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-12 items-center justify-center rounded-full transition-colors mb-0.5",
                    active ? "bg-[#EEF2FF]" : "bg-transparent"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      active ? "stroke-[2.25]" : "stroke-[1.75]"
                    )}
                  />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
