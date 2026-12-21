import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  GraduationCap,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getCurrentStaff, getSchoolSettings } from "@/lib/auth/guards";
import { Badge, Card } from "@/components/ui";
import { formatDateId, formatShortDateId } from "@/lib/utils";
import type { MemorizationLog } from "@/types";

export default async function AdminDashboardPage() {
  const admin = createAdminSupabaseClient();

  const [
    staff,
    school,
    { data: studentsData },
    { data: teachersData },
    { data: groupsData },
    { data: logsData },
    { data: certsData },
  ] = await Promise.all([
    getCurrentStaff(),
    getSchoolSettings(),
    admin
      .from("students")
      .select("id, nis, full_name, status, photo_url, group:groups(id, name)"),
    admin
      .from("users")
      .select("id, name, role, is_active")
      .eq("role", "teacher")
      .eq("is_active", true),
    admin.from("groups").select("id, name"),
    admin
      .from("memorization_logs")
      .select(
        "*, student:students(id, nis, full_name, photo_url, group:groups(id, name))"
      )
      .order("log_date", { ascending: false })
      .limit(500),
    admin
      .from("certificates")
      .select(
        "id, title, achievement_type, status, created_at, student:students(full_name, nis)"
      )
      .order("created_at", { ascending: false }),
  ]);

  const students = (studentsData ?? []) as unknown as {
    id: string;
    nis: string;
    full_name: string;
    status: string;
    photo_url?: string | null;
    group: { id: string; name: string } | null;
  }[];
  const activeStudents = students.filter((s) => s.status === "active").length;
  const totalTeachers = (teachersData ?? []).length;
  const totalGroups = (groupsData ?? []).length;
  const logs = (logsData ?? []) as unknown as (MemorizationLog & {
    student?: {
      id: string;
      nis: string;
      full_name: string;
      photo_url?: string | null;
      group?: { id: string; name: string } | null;
    } | null;
  })[];
  const certs = (certsData ?? []) as unknown as {
    id: string;
    title: string;
    achievement_type: string;
    status: string;
    created_at: string;
    student: { full_name: string; nis: string } | null;
  }[];

  const pendingCerts = certs.filter((c) => c.status === "pending");
  const publishedCerts = certs.filter((c) => c.status === "published");

  // Statistik kehadiran
  const totalLogs = logs.length;
  const countHadir = logs.filter((l) => l.attendance_status === "hadir").length;
  const countIzin = logs.filter((l) => l.attendance_status === "izin").length;
  const countSakit = logs.filter((l) => l.attendance_status === "sakit").length;
  const countAlpa = logs.filter((l) => l.attendance_status === "alpa").length;
  const attendancePct =
    totalLogs > 0 ? Math.round((countHadir / totalLogs) * 100) : 0;

  // Sebaran jenis setoran
  const countZiyadah = logs.filter((l) => l.log_type === "ziyadah").length;
  const countMurojaah = logs.filter((l) => l.log_type === "murojaah").length;
  const countTargetMet = logs.filter((l) => l.target_met).length;
  const countNonSetor = Math.max(0, totalLogs - countZiyadah - countMurojaah);

  const ziyadahPct =
    totalLogs > 0 ? Math.round((countZiyadah / totalLogs) * 100) : 0;
  const murojaahPct =
    totalLogs > 0 ? Math.round((countMurojaah / totalLogs) * 100) : 0;
  const nonSetorPct = Math.max(0, 100 - ziyadahPct - murojaahPct);

  // Hitung Top Siswa berdasarkan rata-rata nilai bacaan
  const studentScoreMap = new Map<
    string,
    {
      name: string;
      group: string;
      photoUrl: string | null;
      sum: number;
      count: number;
      logs: number;
    }
  >();
  for (const l of logs) {
    if (!l.student) continue;
    const avgRow = [l.score_fluency, l.score_tajwid, l.score_makhroj].filter(
      (v): v is number => v !== null && v !== undefined
    );
    const entry = studentScoreMap.get(l.student.id) ?? {
      name: l.student.full_name,
      group: l.student.group?.name ?? "-",
      photoUrl: l.student.photo_url ?? null,
      sum: 0,
      count: 0,
      logs: 0,
    };
    entry.logs += 1;
    if (avgRow.length > 0) {
      entry.sum += avgRow.reduce((a, b) => a + b, 0) / avgRow.length;
      entry.count += 1;
    }
    studentScoreMap.set(l.student.id, entry);
  }

  const topStudents = Array.from(studentScoreMap.values())
    .map((s) => ({
      ...s,
      avg: s.count > 0 ? Math.round(s.sum / s.count) : 0,
    }))
    .sort((a, b) => b.avg - a.avg || b.logs - a.logs)
    .slice(0, 4);

  const allScores = logs
    .flatMap((l) => [l.score_fluency, l.score_tajwid, l.score_makhroj])
    .filter((v): v is number => v !== null && v !== undefined);
  const overallAvg =
    allScores.length > 0
      ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
      : 0;

  const targetPct =
    countZiyadah + countMurojaah > 0
      ? Math.round((countTargetMet / (countZiyadah + countMurojaah)) * 100)
      : 0;

  const todayStr = formatDateId(new Date().toISOString().slice(0, 10));
  const logoUrl = school.logo_url || "/logo-smpit.jpg";
  const adminFirstName = staff?.name ?? "Admin Tahfidz";

  // Hitung data nyata 6 bulan terakhir untuk grafik Tren Ziyadah & Muroja'ah
  const nowDate = new Date();
  const monthlyTrend: {
    label: string;
    ziyadah: number;
    murojaah: number;
  }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d);
    const mLogs = logs.filter((l) => l.log_date.startsWith(ym));
    monthlyTrend.push({
      label,
      ziyadah: mLogs.filter((l) => l.log_type === "ziyadah").length,
      murojaah: mLogs.filter((l) => l.log_type === "murojaah").length,
    });
  }

  const maxTrendVal = Math.max(
    1,
    ...monthlyTrend.map((m) => Math.max(m.ziyadah, m.murojaah))
  );
  const chartXs = [36, 136, 236, 336, 436, 535];
  const toY = (val: number) => Math.round(150 - (val / maxTrendVal) * 102);

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const midX = Math.round((pts[i].x + pts[i + 1].x) / 2);
      d += ` C${midX} ${pts[i].y}, ${midX} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
    }
    return d;
  };

  const ziyadahPts = monthlyTrend.map((m, i) => ({
    x: chartXs[i],
    y: toY(m.ziyadah),
    val: m.ziyadah,
  }));
  const murojaahPts = monthlyTrend.map((m, i) => ({
    x: chartXs[i],
    y: toY(m.murojaah),
    val: m.murojaah,
  }));

  const ziyadahLine = buildSmoothPath(ziyadahPts);
  const ziyadahArea = `${ziyadahLine} L${chartXs[5]} 155 L${chartXs[0]} 155 Z`;
  const murojaahLine = buildSmoothPath(murojaahPts);
  const murojaahArea = `${murojaahLine} L${chartXs[5]} 155 L${chartXs[0]} 155 Z`;

  const peakIdx = ziyadahPts.reduce(
    (best, pt, idx) => (pt.val >= ziyadahPts[best].val ? idx : best),
    0
  );
  const peakPt = ziyadahPts[peakIdx];
  const peakLabelX = Math.min(492, Math.max(40, peakPt.x));

  // Donut SVG math (r=54, C = 339.29)
  const C = 339.29;
  const seg1 = (ziyadahPct / 100) * C;
  const seg2 = (murojaahPct / 100) * C;
  const seg3 = Math.max(0, C - seg1 - seg2);

  // Semi-circle Gauge math (r=64, semiC = 201)
  const semiC = 201;
  const gaugeFill = (attendancePct / 100) * semiC;

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* HERO WELCOME BANNER — Executive Royal Navy + Gold Accent            */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#131A5C] via-[#1D267D] to-[#2B3EB0] text-white shadow-[0_18px_40px_-14px_rgba(29,38,125,0.45)] animate-fade-up">
        {/* Background Optional Custom School Banner Overlay */}
        {school.banner_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={school.banner_url}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
          />
        ) : null}

        {/* Subtle Architectural Geometric SVG Pattern */}
        <svg
          aria-hidden="true"
          className="absolute -right-12 -top-12 h-72 w-72 text-white/[0.06] pointer-events-none"
          viewBox="0 0 200 200"
          fill="none"
        >
          <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="64" stroke="currentColor" strokeWidth="1.5" />
          <rect
            x="45"
            y="45"
            width="110"
            height="110"
            stroke="currentColor"
            strokeWidth="1.5"
            transform="rotate(45 100 100)"
          />
          <rect
            x="45"
            y="45"
            width="110"
            height="110"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        <div className="relative z-10 p-5 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: School Identity + Warm Welcome */}
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-white p-1.5 shadow-lg ring-4 ring-white/15 shrink-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={`Logo ${school.name}`}
                className="h-full w-full object-contain rounded-xl"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-indigo-100">
                  <Calendar className="h-3.5 w-3.5 text-amber-300" />
                  {todayStr}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/30 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                  <Sparkles className="h-3 w-3" />
                  Dashboard Utama
                </span>
              </div>

              <h1 className="mt-2.5 text-fluid-title font-bold tracking-tight text-white">
                Assalamu&apos;alaikum, {adminFirstName}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-indigo-100/90 max-w-2xl leading-relaxed">
                Selamat datang di pusat kendali{" "}
                <strong className="font-semibold text-white">
                  {school.name}
                </strong>
                . Pantau progres setoran Al-Qur&apos;an, kehadiran pertemuan,
                evaluasi bacaan, dan penerbitan e-Sertifikat secara real-time.
              </p>
            </div>
          </div>

          {/* Right: Quick Action Buttons + Live Status Pill */}
          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <Link
              href="/admin/rekap"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white px-4.5 text-sm font-bold text-[#1D267D] shadow-md hover:bg-indigo-50 active:scale-[0.98] transition-all"
            >
              <Download className="h-4 w-4" />
              Unduh Rekap
            </Link>
            <Link
              href="/admin/siswa"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4.5 text-sm font-bold text-slate-950 shadow-md hover:bg-amber-400 active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Tambah Siswa
            </Link>
          </div>
        </div>

        {/* Bottom Executive Strip inside Banner */}
        <div className="relative z-10 border-t border-white/10 bg-black/15 px-5 sm:px-7 lg:px-8 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-indigo-200">Target Tercapai:</span>
            <strong className="text-white font-bold">{targetPct}%</strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
            <span className="text-indigo-200">Menunggu Approval:</span>
            <strong className="text-white font-bold">
              {pendingCerts.length} sertifikat
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-300 shrink-0" />
            <span className="text-indigo-200">Guru Aktif:</span>
            <strong className="text-white font-bold">{totalTeachers} guru</strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-300 shrink-0" />
            <span className="text-indigo-200">Rombel Tahfidz:</span>
            <strong className="text-white font-bold">
              {totalGroups} kelompok
            </strong>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4 KPI CARDS — Staggered Fade-Up + Hover Lift + Sparklines           */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-fade-up delay-75">
        {/* Card 1: Siswa Aktif */}
        <Link href="/admin/siswa" className="group block">
          <Card className="card-lift hover:border-[#1D267D]/35 h-full">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1D267D] ring-1 ring-[#1D267D]/10">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-slate-600">
                  Siswa Aktif
                </span>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-[#1D267D] group-hover:text-white transition-colors">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-fluid-kpi font-bold text-slate-900">
                  {activeStudents}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-600 flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {totalGroups} Kelas / Kelompok
                </p>
              </div>
              <svg
                viewBox="0 0 80 34"
                className="w-20 h-9 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M2 28 L18 22 L32 25 L48 12 L62 16 L78 5"
                  fill="none"
                  stroke="#1D267D"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </Card>
        </Link>

        {/* Card 2: Total Setoran */}
        <Link href="/admin/setoran" className="group block">
          <Card className="card-lift hover:border-[#3B5BDB]/40 h-full">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#3B5BDB] ring-1 ring-[#3B5BDB]/15">
                  <ClipboardList className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-slate-600">
                  Total Setoran
                </span>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-[#3B5BDB] group-hover:text-white transition-colors">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-fluid-kpi font-bold text-slate-900">
                  {totalLogs}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#3B5BDB]">
                  {countTargetMet} target tercapai
                </p>
              </div>
              <svg
                viewBox="0 0 80 34"
                className="w-20 h-9 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M2 24 L16 26 L30 17 L46 20 L62 9 L78 12"
                  fill="none"
                  stroke="#3B5BDB"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </Card>
        </Link>

        {/* Card 3: Rata-Rata Nilai */}
        <Link href="/admin/rekap" className="group block">
          <Card className="card-lift hover:border-emerald-300 h-full">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-slate-600">
                  Rata-Rata Nilai
                </span>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-fluid-kpi font-bold text-slate-900">
                  {overallAvg}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">
                  Kehadiran {attendancePct}%
                </p>
              </div>
              <svg
                viewBox="0 0 80 34"
                className="w-20 h-9 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M2 27 L18 23 L34 18 L50 15 L64 11 L78 6"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </Card>
        </Link>

        {/* Card 4: e-Sertifikat */}
        <Link href="/admin/sertifikat" className="group block">
          <Card className="card-lift hover:border-amber-300 h-full">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                  <Award className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-slate-600">
                  e-Sertifikat
                </span>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-fluid-kpi font-bold text-slate-900">
                  {publishedCerts.length}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-700">
                  {pendingCerts.length} menunggu approval
                </p>
              </div>
              <svg
                viewBox="0 0 80 34"
                className="w-20 h-9 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M2 26 L20 20 L36 22 L52 14 L66 16 L78 7"
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </Card>
        </Link>
      </div>

      {/* =================================================================== */}
      {/* ANALYTICS ROW (7:5) — Fluid Dual-Area Trend + Donut Composition     */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-up delay-150">
        {/* Left: Tren Setoran Ziyadah & Muroja'ah */}
        <Card className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tren Setoran Ziyadah &amp; Muroja&apos;ah
                </h2>
                <p className="text-xs text-slate-500">
                  Perkembangan aktivitas setoran hafalan semester berjalan
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[#1D267D]">
                  <span className="h-2 w-2 rounded-full bg-[#1D267D]" />
                  Ziyadah
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Muroja&apos;ah
                </span>
              </div>
            </div>

            <div className="w-full">
              <svg
                viewBox="0 0 560 190"
                className="w-full h-auto max-h-52"
                role="img"
                aria-label="Grafik tren setoran Ziyadah dan Muroja'ah"
              >
                <defs>
                  <linearGradient id="navyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1D267D" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#1D267D" stopOpacity="0.01" />
                  </linearGradient>
                  <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[30, 70, 110, 150].map((y) => (
                  <line
                    key={y}
                    x1="28"
                    y1={y}
                    x2="545"
                    y2={y}
                    stroke="#E4EAF6"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                ))}

                <path d={ziyadahArea} fill="url(#navyGrad)" />
                <path
                  d={ziyadahLine}
                  fill="none"
                  stroke="#1D267D"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />

                <path d={murojaahArea} fill="url(#emeraldGrad)" />
                <path
                  d={murojaahLine}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />

                {ziyadahPts.map((pt, i) => (
                  <circle
                    key={`z-${i}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={i === peakIdx ? 5.5 : 3.5}
                    fill="#1D267D"
                    stroke="#FFFFFF"
                    strokeWidth={i === peakIdx ? 2.5 : 1.5}
                  />
                ))}
                {murojaahPts.map((pt, i) => (
                  <circle
                    key={`m-${i}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.2}
                    fill="#10B981"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                ))}

                <line
                  x1={peakPt.x}
                  y1={peakPt.y}
                  x2={peakPt.x}
                  y2="155"
                  stroke="#1D267D"
                  strokeOpacity="0.25"
                  strokeDasharray="3 3"
                />
                <rect
                  x={peakLabelX - 36}
                  y={Math.max(6, peakPt.y - 32)}
                  width="72"
                  height="22"
                  rx="9"
                  fill="#1D267D"
                />
                <text
                  x={peakLabelX}
                  y={Math.max(21, peakPt.y - 17)}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="700"
                >
                  {peakPt.val} Ziyadah
                </text>

                {monthlyTrend.map((m, i) => (
                  <text
                    key={m.label}
                    x={chartXs[i]}
                    y="175"
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="11"
                    fontWeight="500"
                  >
                    {m.label}
                  </text>
                ))}
              </svg>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#EEF2FF] grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#F3F6FC] p-3">
              <p className="text-[11px] font-medium text-slate-500">Ziyadah</p>
              <p className="mt-0.5 text-base font-bold text-[#1D267D]">
                {countZiyadah} setoran
              </p>
            </div>
            <div className="rounded-xl bg-[#F3F6FC] p-3">
              <p className="text-[11px] font-medium text-slate-500">
                Muroja&apos;ah
              </p>
              <p className="mt-0.5 text-base font-bold text-emerald-700">
                {countMurojaah} setoran
              </p>
            </div>
            <div className="rounded-xl bg-[#F3F6FC] p-3">
              <p className="text-[11px] font-medium text-slate-500">
                Guru Aktif
              </p>
              <p className="mt-0.5 text-base font-bold text-slate-900">
                {totalTeachers} guru
              </p>
            </div>
            <div className="rounded-xl bg-[#F3F6FC] p-3">
              <p className="text-[11px] font-medium text-slate-500">
                Target Tercapai
              </p>
              <p className="mt-0.5 text-base font-bold text-amber-700">
                {countTargetMet} capaian
              </p>
            </div>
          </div>
        </Card>

        {/* Right: Komposisi Setoran (Donut Chart) */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Komposisi Setoran
                </h2>
                <p className="text-xs text-slate-500">
                  Proporsi Ziyadah, Muroja&apos;ah &amp; Uzur
                </p>
              </div>
              <Badge variant="navy">Semester Aktif</Badge>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 py-2">
              <div className="relative flex items-center justify-center shrink-0">
                <svg
                  width="152"
                  height="152"
                  viewBox="0 0 148 148"
                  role="img"
                  aria-label="Donut chart komposisi setoran"
                >
                  <circle
                    cx="74"
                    cy="74"
                    r="54"
                    fill="none"
                    stroke="#EEF2FF"
                    strokeWidth="20"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r="54"
                    fill="none"
                    stroke="#1D267D"
                    strokeWidth="20"
                    strokeDasharray={`${seg1} ${C}`}
                    strokeDashoffset="0"
                    transform="rotate(-90 74 74)"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r="54"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="20"
                    strokeDasharray={`${seg2} ${C}`}
                    strokeDashoffset={`${-seg1}`}
                    transform="rotate(-90 74 74)"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r="54"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="20"
                    strokeDasharray={`${seg3} ${C}`}
                    strokeDashoffset={`${-(seg1 + seg2)}`}
                    transform="rotate(-90 74 74)"
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-2xl font-bold text-slate-900">
                    {totalLogs}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Catatan
                  </p>
                </div>
              </div>

              <div className="flex-1 w-full space-y-3">
                <div className="flex items-center justify-between text-sm rounded-xl bg-[#F8FAFF] px-3 py-2 border border-[#EEF2FF]">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full bg-[#1D267D]" />
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">
                        Ziyadah
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {countZiyadah} catatan
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-[#1D267D]">{ziyadahPct}%</span>
                </div>

                <div className="flex items-center justify-between text-sm rounded-xl bg-emerald-50/50 px-3 py-2 border border-emerald-100">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full bg-emerald-500" />
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">
                        Muroja&apos;ah
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {countMurojaah} catatan
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-emerald-700">
                    {murojaahPct}%
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm rounded-xl bg-amber-50/50 px-3 py-2 border border-amber-100">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full bg-amber-500" />
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">
                        Izin / Uzur
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {countNonSetor} catatan
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-amber-700">
                    {nonSetorPct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-gradient-to-r from-[#EEF2FF] to-[#F8FAFF] border border-[#C7D2FE] px-3.5 py-3 flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1D267D] text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="text-xs text-[#1D267D] leading-snug">
              <strong>Ziyadah</strong> mendominasi aktivitas hafalan dengan{" "}
              <strong>{ziyadahPct}%</strong> dari total pertemuan tercatat.
            </p>
          </div>
        </Card>
      </div>

      {/* =================================================================== */}
      {/* BOTTOM 3-COLUMN ROW — Top Students, Attendance Gauge, Certificates  */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-fade-up delay-225">
        {/* 1. Siswa Nilai Terbaik */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Siswa Nilai Terbaik
              </h2>
              <p className="text-xs text-slate-500">
                Rata-rata Kelancaran, Tajwid &amp; Makhroj
              </p>
            </div>
            <Link
              href="/admin/siswa"
              className="text-xs font-semibold text-[#1D267D] hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          {topStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Belum ada data nilai setoran.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topStudents.map((s, idx) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFF] border border-[#EEF2FF] px-3 py-2.5 hover:border-[#C7D2FE] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {s.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.photoUrl}
                        alt={s.name}
                        className="h-9 w-9 rounded-full object-cover border border-[#C7D2FE] shrink-0"
                      />
                    ) : (
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                          idx === 0
                            ? "bg-amber-500"
                            : idx === 1
                              ? "bg-[#1D267D]"
                              : "bg-[#3B5BDB]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {s.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Kelas {s.group} &middot; {s.logs} setoran
                      </p>
                    </div>
                  </div>
                  <Badge variant="navy">{s.avg}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* 2. Ringkasan Kehadiran (Semi-circle Gauge) */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Status Kehadiran
              </h2>
              <p className="text-xs text-slate-500">
                Akumulasi pertemuan tahfidz
              </p>
            </div>
            <Badge variant="emerald">{attendancePct}% Hadir</Badge>
          </div>

          <div className="flex justify-center py-2">
            <svg
              width="188"
              height="108"
              viewBox="0 0 180 104"
              role="img"
              aria-label="Gauge persentase kehadiran siswa"
            >
              <path
                d="M 26 90 A 64 64 0 0 1 154 90"
                fill="none"
                stroke="#E4EAF6"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 26 90 A 64 64 0 0 1 154 90"
                fill="none"
                stroke="#1D267D"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={`${gaugeFill} ${semiC}`}
              />
              <text
                x="90"
                y="76"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="24"
                fontWeight="700"
              >
                {attendancePct}%
              </text>
              <text
                x="90"
                y="95"
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontWeight="600"
              >
                KEHADIRAN
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2">
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2 text-center">
              <p className="text-base font-bold text-emerald-700">
                {countHadir}
              </p>
              <p className="text-[11px] font-medium text-emerald-800">Hadir</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-100 p-2 text-center">
              <p className="text-base font-bold text-amber-700">{countIzin}</p>
              <p className="text-[11px] font-medium text-amber-800">Izin</p>
            </div>
            <div className="rounded-xl bg-sky-50 border border-sky-100 p-2 text-center">
              <p className="text-base font-bold text-sky-700">{countSakit}</p>
              <p className="text-[11px] font-medium text-sky-800">Sakit</p>
            </div>
            <div className="rounded-xl bg-red-50 border border-red-100 p-2 text-center">
              <p className="text-base font-bold text-red-600">{countAlpa}</p>
              <p className="text-[11px] font-medium text-red-700">Alpa</p>
            </div>
          </div>
        </Card>

        {/* 3. Pengajuan e-Sertifikat & Shortcut Master */}
        <Card className="flex flex-col justify-between md:col-span-2 xl:col-span-1">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pengajuan e-Sertifikat
                </h2>
                <p className="text-xs text-slate-500">
                  Antrean persetujuan Admin
                </p>
              </div>
              <Link
                href="/admin/sertifikat"
                className="text-xs font-semibold text-[#1D267D] hover:underline"
              >
                Kelola
              </Link>
            </div>

            {pendingCerts.length === 0 ? (
              <div className="rounded-xl bg-[#F3F6FC] p-5 text-center border border-[#E4EAF6]">
                <p className="text-sm font-semibold text-slate-700">
                  Semua pengajuan sudah diproses
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Total {publishedCerts.length} e-Sertifikat telah diterbitkan.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingCerts.slice(0, 3).map((cert) => (
                  <Link
                    key={cert.id}
                    href="/admin/sertifikat"
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E4EAF6] bg-[#F8FAFF] px-3 py-2.5 hover:border-[#1D267D]/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {cert.student?.full_name ?? "Siswa"}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {cert.achievement_type} &middot;{" "}
                        {formatShortDateId(cert.created_at)}
                      </p>
                    </div>
                    <Badge variant="amber">Tinjau</Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#EEF2FF] grid grid-cols-2 gap-2.5">
            <Link
              href="/admin/guru"
              className="rounded-xl bg-[#F3F6FC] hover:bg-[#EEF2FF] p-3 transition-colors flex items-center gap-2.5"
            >
              <Users className="h-4 w-4 text-[#1D267D] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {totalTeachers} Guru
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Pengampu aktif
                </p>
              </div>
            </Link>
            <Link
              href="/admin/kelompok"
              className="rounded-xl bg-[#F3F6FC] hover:bg-[#EEF2FF] p-3 transition-colors flex items-center gap-2.5"
            >
              <BookOpen className="h-4 w-4 text-[#1D267D] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {totalGroups} Kelompok
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Rombel tahfidz
                </p>
              </div>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
