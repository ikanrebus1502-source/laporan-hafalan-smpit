"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";
import {
  HafidzMascot,
  type MascotMood,
} from "@/components/ui/HafidzMascot";
import { setTabAuthRole } from "@/components/auth/TabSessionGuard";

export function LoginClient({
  schoolName,
  logoUrl,
  bannerUrl,
  isLocalPreview,
}: {
  schoolName: string;
  logoUrl: string;
  bannerUrl: string | null;
  isLocalPreview: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showAuthLoader, hideAuthLoader } = useUiFeedback();

  const tabParam = searchParams.get("tab");
  const reasonParam = searchParams.get("reason");
  const [activeTab, setActiveTab] = useState<"wali" | "staff">(
    tabParam === "staff" ? "staff" : "wali"
  );
  // Di mobile (< lg), bisa mulai dari kartu Welcome lalu klik menuju Form
  const [mobileStep, setMobileStep] = useState<"welcome" | "form">(
    tabParam ? "form" : "welcome"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<"none" | "id" | "secret">(
    "none"
  );
  const [showSecret, setShowSecret] = useState(false);

  // Pre-warm database cache di belakang layar saat user mengetik username/NIS di halaman login
  useEffect(() => {
    void fetch("/api/auth/warmup", { method: "GET", cache: "no-store" }).catch(
      () => undefined
    );
  }, []);

  // State Orang Tua (NIS + PIN)
  const [nis, setNis] = useState("");
  const [pin, setPin] = useState("");

  // State Guru / Admin (Username + Password — tanpa email)
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const mascotMood: MascotMood = error
    ? "error"
    : focusedField === "secret" && !showSecret
      ? "covering"
      : focusedField === "id" || (focusedField === "secret" && showSecret)
        ? "looking"
        : "idle";

  const activeTextLength = activeTab === "wali" ? nis.length : username.length;
  const lookX =
    focusedField === "id"
      ? Math.min(5, Math.max(-5, (activeTextLength - 10) * 0.45))
      : 0;

  function choosePortal(portal: "wali" | "staff") {
    setActiveTab(portal);
    setError(null);
    setMobileStep("form");
  }

  async function handleParentLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    showAuthLoader("Memverifikasi NIS & PIN Orang Tua...", logoUrl);
    try {
      const res = await fetch("/api/auth/parent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nis: nis.trim(), pin: pin.trim() }),
      });
      const json = (await res.json()) as { success: boolean; message: string };
      if (!res.ok || !json.success) {
        hideAuthLoader();
        setError(json.message);
        return;
      }
      setTabAuthRole("parent");
      router.replace("/wali");
    } catch {
      hideAuthLoader();
      setError("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    showAuthLoader("Memverifikasi akun Guru / Admin...", logoUrl);
    try {
      const res = await fetch("/api/auth/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = (await res.json()) as {
        success: boolean;
        message?: string;
        redirectTo?: string;
      };
      if (!res.ok || !json.success) {
        hideAuthLoader();
        setError(json.message ?? "Username atau password salah.");
        return;
      }
      const target = json.redirectTo ?? "/admin";
      setTabAuthRole(target.startsWith("/guru") ? "teacher" : "admin");
      router.replace(target);
    } catch {
      hideAuthLoader();
      setError("Terjadi kesalahan saat masuk. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const tintedInputClass =
    "w-full min-h-[48px] rounded-2xl bg-white/14 border border-white/20 px-4 py-2.5 text-base text-white placeholder:text-indigo-200/80 focus:bg-white/20 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/35 transition-all";

  return (
    <div className="relative min-h-dvh overflow-hidden flex flex-col items-center justify-center px-4 py-8 sm:py-12 pt-safe pb-safe bg-[#101645]">
      {/* Ambient Mesh Background selaras warna logo Royal Navy + Indigo + Warm Cream */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 18% 20%, rgba(59, 91, 219, 0.55) 0%, transparent 48%), radial-gradient(circle at 82% 18%, rgba(99, 102, 241, 0.45) 0%, transparent 45%), radial-gradient(circle at 50% 92%, rgba(253, 251, 247, 0.28) 0%, transparent 52%), linear-gradient(155deg, #0D1238 0%, #1D267D 52%, #243399 100%)",
        }}
      />

      {bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bannerUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-10 mix-blend-luminosity"
        />
      ) : null}

      {/* Container 2-Kartu ala Referensi (1 kartu adaptif di HP, 2 kartu berdampingan di Tablet/Desktop) */}
      <div className="relative z-10 w-full max-w-[390px] lg:max-w-[820px] grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center">
        {/* ================================================================= */}
        {/* KARTU KIRI: Welcome & Role Picker (Warm Cream + Peeking Mascot)   */}
        {/* ================================================================= */}
        <div
          className={cn(
            "relative overflow-hidden rounded-[36px] bg-[#FDFBF7] text-slate-900 shadow-[0_24px_60px_rgba(9,13,44,0.45)] flex flex-col justify-between min-h-[540px] sm:min-h-[570px] animate-fade-up",
            mobileStep === "form" ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Ornamen Bulatan Geometris di Puncak Kartu (mengikuti komposisi referensi) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -left-8 h-36 w-36 rounded-full bg-[#1D267D]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-5 left-[54%] h-14 w-14 rounded-full bg-[#F59E0B]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-4 -right-10 h-32 w-32 rounded-full bg-[#93A8F8]/70"
          />

          {/* Logo Sekolah di Pojok Kiri Atas di atas bulatan navy */}
          <div className="relative z-10 px-7 pt-6 flex items-center justify-between">
            <div className="h-14 w-14 rounded-full bg-white p-1 shadow-md ring-2 ring-white overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={`Logo ${schoolName}`}
                className="h-full w-full object-contain rounded-full"
              />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] px-3 py-1 text-[11px] font-bold text-[#1D267D]">
              <Sparkles className="h-3 w-3 text-amber-600" />
              Tahfidz Digital
            </span>
          </div>

          {/* Konten Utama Welcome */}
          <div className="relative z-10 px-7 pt-8 pb-4 space-y-5">
            <div>
              <h1 className="text-[28px] sm:text-[31px] font-extrabold leading-[1.15] tracking-tight text-slate-900">
                Pantau hafalan
                <br />
                lebih dekat!
              </h1>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                Laporan Ziyadah, Muroja&apos;ah, absensi, nilai bacaan &amp;
                e-Sertifikat{" "}
                <strong className="font-semibold text-[#1D267D]">
                  {schoolName}
                </strong>
                .
              </p>
            </div>

            {/* 2 Tombol Pill Besar (persis struktur kartu kiri referensi) */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => choosePortal("wali")}
                className={cn(
                  "w-full min-h-[50px] rounded-full px-5 text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer",
                  activeTab === "wali"
                    ? "bg-[#131A5C] text-white shadow-[0_10px_22px_rgba(19,26,92,0.28)] hover:bg-[#1D267D]"
                    : "bg-[#EEF2FF] text-[#1D267D] hover:bg-[#E0E7FF]"
                )}
              >
                <UserCheck className="h-4 w-4" />
                Masuk Orang Tua (NIS + PIN)
              </button>

              <button
                type="button"
                onClick={() => choosePortal("staff")}
                className={cn(
                  "w-full min-h-[50px] rounded-full px-5 text-sm font-bold flex items-center justify-center gap-2 border-2 transition-all cursor-pointer",
                  activeTab === "staff"
                    ? "bg-[#1D267D] border-[#1D267D] text-white shadow-[0_10px_22px_rgba(29,38,125,0.25)]"
                    : "bg-white border-[#1D267D]/30 text-[#1D267D] hover:border-[#1D267D] hover:bg-[#EEF2FF]/60"
                )}
              >
                <ShieldCheck className="h-4 w-4" />
                Masuk Guru Tahfidz / Admin
              </button>
            </div>
          </div>

          {/* Maskot Mengintip di Bawah Kartu Kiri */}
          <div className="relative z-10 mt-auto pt-2">
            <HafidzMascot variant="peeking" />
          </div>
        </div>

        {/* ================================================================= */}
        {/* KARTU KANAN: Form Login Interaktif (Royal Navy + Mascot Eyes)     */}
        {/* ================================================================= */}
        <div
          className={cn(
            "relative overflow-hidden rounded-[36px] bg-gradient-to-b from-[#1D267D] via-[#1B2475] to-[#131A5C] text-white shadow-[0_28px_65px_rgba(9,13,44,0.55)] border border-white/15 px-6 sm:px-7 pt-5 pb-7 flex flex-col justify-between min-h-[540px] sm:min-h-[570px] lg:-translate-y-4 animate-fade-up delay-75",
            mobileStep === "welcome" ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Tombol Kembali (khusus tampilan mobile) + Switcher Mini */}
          <div className="flex items-center justify-between gap-2 mb-1">
            <button
              type="button"
              onClick={() => setMobileStep("welcome")}
              className="lg:hidden inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-indigo-100 hover:bg-white/20 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali
            </button>

            <div className="ml-auto inline-flex rounded-full bg-black/20 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("wali");
                  setError(null);
                }}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer",
                  activeTab === "wali"
                    ? "bg-amber-400 text-slate-950"
                    : "text-indigo-200 hover:text-white"
                )}
              >
                Orang Tua
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("staff");
                  setError(null);
                }}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer",
                  activeTab === "staff"
                    ? "bg-amber-400 text-slate-950"
                    : "text-indigo-200 hover:text-white"
                )}
              >
                Guru / Admin
              </button>
            </div>
          </div>

          {/* Wajah Maskot Interaktif (Mata melirik & menutup saat ketik PIN/Password!) */}
          <div className="my-1">
            <HafidzMascot variant="header" mood={mascotMood} lookX={lookX} />
          </div>

          {/* Judul Form */}
          <div className="text-center mb-4">
            <h2 className="text-2xl font-extrabold tracking-tight text-white">
              {activeTab === "wali"
                ? "Siap Pantau Hafalan?"
                : "Portal Guru & Admin"}
            </h2>
            <p className="mt-1 text-xs text-indigo-200">
              {activeTab === "wali"
                ? "Masukkan NIS dan 6 digit PIN siswa"
                : "Masuk menggunakan username & password"}
            </p>
          </div>

          {/* Pesan Keamanan saat link disalin ke tab baru atau login di perangkat lain */}
          {!error && reasonParam === "new_tab" ? (
            <div
              role="status"
              className="mb-3.5 rounded-2xl bg-amber-400/15 border border-amber-300/35 px-3.5 py-2.5 text-xs font-medium text-amber-100 leading-relaxed"
            >
              Demi keamanan data, membuka tautan di tab baru mewajibkan login
              ulang.
            </div>
          ) : null}
          {!error && reasonParam === "other_device" ? (
            <div
              role="alert"
              className="mb-3.5 rounded-2xl bg-red-500/20 border border-red-300/40 px-3.5 py-2.5 text-xs font-medium text-red-100 leading-relaxed"
            >
              Sesi berakhir karena akun ini sedang login di perangkat lain
              (kebijakan 1 Akun = 1 Perangkat).
            </div>
          ) : null}

          {/* Pesan Error */}
          {error ? (
            <div
              role="alert"
              className="mb-3.5 rounded-2xl bg-red-500/20 border border-red-300/40 px-3.5 py-2.5 text-xs font-medium text-red-100 leading-relaxed"
            >
              {error}
            </div>
          ) : null}

          {/* Form Input */}
          {activeTab === "wali" ? (
            <form onSubmit={handleParentLogin} className="space-y-3">
              <div>
                <label htmlFor="nis" className="sr-only">
                  Nomor Induk Siswa (NIS)
                </label>
                <input
                  id="nis"
                  name="nis"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Nomor Induk Siswa (NIS)"
                  value={nis}
                  onFocus={() => setFocusedField("id")}
                  onBlur={() => setFocusedField("none")}
                  onChange={(e) => setNis(e.target.value)}
                  className={tintedInputClass}
                />
              </div>

              <div className="relative">
                <label htmlFor="pin" className="sr-only">
                  PIN 6 Digit
                </label>
                <input
                  id="pin"
                  name="pin"
                  type={showSecret ? "text" : "password"}
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoComplete="current-password"
                  placeholder="PIN Rahasia (6 digit)"
                  value={pin}
                  onFocus={() => setFocusedField("secret")}
                  onBlur={() => setFocusedField("none")}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  className={`${tintedInputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((s) => !s)}
                  aria-label={showSecret ? "Sembunyikan PIN" : "Tampilkan PIN"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 inline-flex items-center justify-center rounded-xl text-indigo-200 hover:text-white cursor-pointer"
                >
                  {showSecret ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-1 w-full min-h-[50px] rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 text-sm font-extrabold shadow-[0_10px_24px_rgba(245,158,11,0.32)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {loading ? "Memverifikasi..." : "Masuk Portal Orang Tua"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleStaffLogin} className="space-y-3">
              <div>
                <label htmlFor="username" className="sr-only">
                  Username Guru / Admin
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Username Guru / Admin"
                  value={username}
                  onFocus={() => setFocusedField("id")}
                  onBlur={() => setFocusedField("none")}
                  onChange={(e) => setUsername(e.target.value)}
                  className={tintedInputClass}
                />
              </div>

              <div className="relative">
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type={showSecret ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Password"
                  value={password}
                  onFocus={() => setFocusedField("secret")}
                  onBlur={() => setFocusedField("none")}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${tintedInputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((s) => !s)}
                  aria-label={
                    showSecret ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 inline-flex items-center justify-center rounded-xl text-indigo-200 hover:text-white cursor-pointer"
                >
                  {showSecret ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-1 w-full min-h-[50px] rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 text-sm font-extrabold shadow-[0_10px_24px_rgba(245,158,11,0.32)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                <User className="h-4 w-4" />
                {loading ? "Memeriksa Akun..." : "Masuk Sekarang"}
              </button>
            </form>
          )}

          {/* Quick Preview Buttons (hanya muncul saat mode preview lokal aktif) */}
          {isLocalPreview ? (
            <div className="mt-4 pt-3 border-t border-white/12 space-y-2">
              <p className="text-[11px] text-center font-medium text-indigo-200">
                Isi cepat akun preview lokal:
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("staff");
                    setUsername("admin");
                    setPassword("admin123");
                    setError(null);
                  }}
                  className="min-h-[38px] rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("staff");
                    setUsername("guru1");
                    setPassword("guru123");
                    setError(null);
                  }}
                  className="min-h-[38px] rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  Guru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("wali");
                    setNis("2025001");
                    setPin("123456");
                    setError(null);
                  }}
                  className="min-h-[38px] rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  Wali
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-[11px] text-center text-indigo-200/80">
              Lupa PIN? Hubungi Admin Tahfidz {schoolName}.
            </p>
          )}
        </div>
      </div>

      <p className="relative z-10 mt-6 text-center text-xs text-indigo-200/75">
        &copy; {new Date().getFullYear()} {schoolName}
      </p>
    </div>
  );
}
