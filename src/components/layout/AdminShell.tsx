"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";
import { clearTabAuthRole } from "@/components/auth/TabSessionGuard";
import { BackgroundPrefetcher } from "@/components/providers/BackgroundPrefetcher";

interface AdminShellProps {
  schoolName: string;
  logoUrl: string;
  bannerUrl?: string | null;
  userName: string;
  userAvatarUrl?: string | null;
  children: React.ReactNode;
}

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/siswa", label: "Data Siswa", icon: GraduationCap },
  { href: "/admin/guru", label: "Guru Tahfidz", icon: Users },
  { href: "/admin/kelompok", label: "Kelas / Kelompok", icon: BookOpen },
  { href: "/admin/setoran", label: "Setoran & Absensi", icon: ClipboardList },
  { href: "/admin/sertifikat", label: "e-Sertifikat", icon: Award },
  { href: "/admin/rekap", label: "Laporan & Rekap", icon: FileSpreadsheet },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
];

const adminRoutes = navItems.map((n) => n.href);

export function AdminShell({
  schoolName,
  logoUrl,
  bannerUrl,
  userName,
  userAvatarUrl,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { startProgress, showAuthLoader, hideAuthLoader } = useUiFeedback();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const currentNav =
    navItems.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href)
    ) ?? navItems[0];

  function handleNavClick(href: string) {
    setOpen(false);
    if (pathname !== href) {
      startProgress();
    }
  }

  async function handleLogout() {
    showAuthLoader("Mengakhiri sesi Admin...", logoUrl);
    clearTabAuthRole();
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      hideAuthLoader();
    }
  }

  const initials = userName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-dvh bg-[#F3F6FC] flex flex-col lg:flex-row">
      <BackgroundPrefetcher routes={adminRoutes} />
      {/* Mobile & iPad Portrait Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white/95 backdrop-blur-xs border-b border-[#E4EAF6] px-3 sm:px-5 py-2.5 pt-safe shadow-2xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka menu navigasi"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#1D267D] hover:bg-[#EEF2FF] active:scale-95 transition-all cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="h-8 w-8 rounded-full bg-white ring-1 ring-[#1D267D]/20 p-0.5 shrink-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Logo SMPIT Amal Insani Jepara"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
          <div className="truncate">
            <p className="text-sm font-bold text-[#1D267D] truncate">
              {currentNav.label}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{schoolName}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href="/admin/sertifikat"
            onClick={() => handleNavClick("/admin/sertifikat")}
            aria-label="Notifikasi pengajuan sertifikat"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-[#EEF2FF] hover:text-[#1D267D] transition-colors"
          >
            <Bell className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {/* Backdrop mobile drawer */}
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-[#0F172A]/45 backdrop-blur-[2px] lg:hidden transition-opacity"
          onClick={() => setOpen(false)}
        />
      ) : null}

      {/* Adaptive 3-Tier White Sidebar (Mobile Drawer <-> iPad/Desktop Collapsible Rail <-> Full Sidebar) */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 bg-white border-r border-[#E4EAF6] flex flex-col transition-all duration-200 ease-out lg:static lg:translate-x-0",
          open ? "translate-x-0 w-72" : "-translate-x-full w-72",
          collapsed ? "lg:w-[84px]" : "lg:w-64"
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "flex items-center px-4 py-5",
            collapsed ? "lg:justify-center" : "justify-between"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-full bg-white ring-2 ring-[#1D267D]/15 p-0.5 shrink-0 overflow-hidden shadow-2xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt="Logo SMPIT Amal Insani Jepara"
                className="h-full w-full object-contain rounded-full"
              />
            </div>
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <p className="text-base font-bold text-[#1D267D] leading-tight truncate">
                Hafalan<span className="text-[#3B5BDB]">AIJ</span>
              </p>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                SMPIT Amal Insani
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup menu"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-[#EEF2FF] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                title={collapsed ? item.label : undefined}
                onClick={() => handleNavClick(item.href)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 min-h-[44px] text-sm font-semibold transition-all duration-150",
                  collapsed && "lg:justify-center lg:px-0",
                  active
                    ? "bg-[#1D267D] text-white shadow-[0_4px_12px_rgba(29,38,125,0.25)]"
                    : "text-slate-600 hover:bg-[#EEF2FF] hover:text-[#1D267D]"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    active ? "text-white" : "text-slate-400"
                  )}
                />
                <span className={cn(collapsed && "lg:hidden")}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Accent Card + Logout */}
        <div className="p-3.5 space-y-2.5 pb-safe">
          <div
            className={cn(
              "rounded-2xl bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF] border border-[#C7D2FE] p-3.5 text-center overflow-hidden",
              collapsed && "lg:hidden"
            )}
          >
            {bannerUrl ? (
              <div className="mb-2.5 -mx-3.5 -mt-3.5 h-20 overflow-hidden border-b border-[#C7D2FE]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerUrl}
                  alt="Banner Sekolah"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="mx-auto mb-2 h-10 w-10 rounded-full bg-white p-1 shadow-xs overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt="Logo Sekolah"
                  className="h-full w-full object-contain rounded-full"
                />
              </div>
            )}
            <p className="text-xs font-bold text-[#1D267D]">
              Tahfidz Digital Sekolah
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">
              Pantau setoran, nilai &amp; e-Sertifikat terpadu.
            </p>
            <Link
              href="/admin/rekap"
              onClick={() => handleNavClick("/admin/rekap")}
              className="mt-2.5 flex min-h-[38px] items-center justify-center rounded-xl bg-[#1D267D] px-3 text-xs font-semibold text-white hover:bg-[#151C5E] transition-colors"
            >
              Unduh Laporan
            </Link>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DCE3F2] bg-white px-3 text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={cn(collapsed && "lg:hidden")}>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop & iPad Landscape Topbar */}
        <header className="hidden lg:flex items-center justify-between gap-4 bg-white/90 backdrop-blur-xs border-b border-[#E4EAF6] px-6 xl:px-8 py-3 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F6FC] text-slate-600 hover:bg-[#EEF2FF] hover:text-[#1D267D] transition-colors cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" />
              ) : (
                <PanelLeftClose className="h-[18px] w-[18px]" />
              )}
            </button>
            <h2 className="text-lg font-bold text-slate-900">
              {currentNav.label}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/siswa"
              onClick={() => handleNavClick("/admin/siswa")}
              className="flex items-center gap-2 rounded-full border border-[#E4EAF6] bg-[#F3F6FC] px-4 py-2 text-sm text-slate-400 hover:border-[#1D267D]/30 hover:text-slate-600 transition-colors w-52 xl:w-64"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Cari siswa, NIS, kelompok...</span>
            </Link>

            <Link
              href="/admin/sertifikat"
              onClick={() => handleNavClick("/admin/sertifikat")}
              aria-label="Pengajuan e-Sertifikat"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F6FC] text-slate-600 hover:bg-[#EEF2FF] hover:text-[#1D267D] transition-colors"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
            </Link>

            <Link
              href="/admin/pengaturan"
              onClick={() => handleNavClick("/admin/pengaturan")}
              aria-label="Pengaturan Sekolah"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F6FC] text-slate-600 hover:bg-[#EEF2FF] hover:text-[#1D267D] transition-colors"
            >
              <Settings className="h-[18px] w-[18px]" />
            </Link>

            <div className="flex items-center gap-2.5 pl-2 border-l border-[#E4EAF6]">
              {userAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={userAvatarUrl}
                  alt={userName}
                  className="h-10 w-10 rounded-full object-cover border border-[#DCE3F2] shadow-xs"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1D267D] text-xs font-bold text-white shadow-xs">
                  {initials || "AD"}
                </div>
              )}
              <div className="leading-tight hidden xl:block">
                <p className="text-sm font-bold text-slate-900">{userName}</p>
                <p className="text-[11px] font-medium text-slate-500">
                  Admin Tahfidz
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-5 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
