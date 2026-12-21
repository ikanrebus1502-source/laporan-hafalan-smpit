import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { renderToBuffer } from "@react-pdf/renderer";
import { getCurrentStaff, getSchoolSettings } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { RecapPdfDocument, type RecapPdfRow } from "@/lib/pdf/RecapPdf";
import {
  ATTENDANCE_LABEL,
  formatScore,
  LOG_TYPE_LABEL,
  PUNCTUALITY_LABEL,
} from "@/lib/utils";
import type { MemorizationLog } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const format = (searchParams.get("format") || "xlsx").toLowerCase();
    const groupId = searchParams.get("groupId") || "";
    const month = searchParams.get("month") || ""; // YYYY-MM
    const logType = searchParams.get("logType") || "";

    const admin = createAdminSupabaseClient();
    const school = await getSchoolSettings();

    // Tentukan daftar group_id yang diizinkan
    let allowedGroupIds: string[] | null = null;
    if (staff.role === "teacher") {
      const { data: myGroups } = await admin
        .from("groups")
        .select("id")
        .eq("teacher_id", staff.id);
      allowedGroupIds = (myGroups ?? []).map((g) => g.id as string);
      if (allowedGroupIds.length === 0) {
        return NextResponse.json(
          { message: "Anda belum memiliki kelompok tahfidz untuk diekspor." },
          { status: 400 }
        );
      }
      if (groupId && !allowedGroupIds.includes(groupId)) {
        return NextResponse.json(
          { message: "Anda hanya dapat mengekspor rekap kelompok bimbingan Anda." },
          { status: 403 }
        );
      }
    }

    // Ambil siswa sesuai filter kelompok
    let studentQuery = admin.from("students").select("id");
    if (groupId) {
      studentQuery = studentQuery.eq("group_id", groupId);
    } else if (allowedGroupIds) {
      studentQuery = studentQuery.in("group_id", allowedGroupIds);
    }
    const { data: students } = await studentQuery;
    const studentIds = (students ?? []).map((s) => s.id as string);

    let logs: MemorizationLog[] = [];
    if (studentIds.length > 0) {
      let logQuery = admin
        .from("memorization_logs")
        .select(
          "*, student:students(id, nis, full_name, group_id, group:groups(id, name))"
        )
        .in("student_id", studentIds)
        .order("log_date", { ascending: false });

      if (month && /^\d{4}-\d{2}$/.test(month)) {
        const [y, m] = month.split("-").map(Number);
        const startDate = `${month}-01`;
        const lastDay = new Date(y, m, 0).getDate();
        const endDate = `${month}-${String(lastDay).padStart(2, "0")}`;
        logQuery = logQuery.gte("log_date", startDate).lte("log_date", endDate);
      }

      if (logType === "ziyadah" || logType === "murojaah") {
        logQuery = logQuery.eq("log_type", logType);
      }

      const { data } = await logQuery.limit(2000);
      logs = (data ?? []) as unknown as MemorizationLog[];
    }

    const periodLabel = month || "Semua Periode";

    const rows: RecapPdfRow[] = logs.map((l) => ({
      date: l.log_date,
      nis: l.student?.nis ?? "-",
      studentName: l.student?.full_name ?? "-",
      groupName: l.student?.group?.name ?? "-",
      attendance: ATTENDANCE_LABEL[l.attendance_status],
      punctuality: PUNCTUALITY_LABEL[l.punctuality_status],
      logType: l.log_type ? LOG_TYPE_LABEL[l.log_type] : "",
      memorization: l.surah
        ? `Juz ${l.juz} ${l.surah}${l.ayah_start ? ` (${l.ayah_start}-${l.ayah_end ?? l.ayah_start})` : ""}`
        : "-",
      fluency: formatScore(l.score_fluency, school.grading_mode),
      tajwid: formatScore(l.score_tajwid, school.grading_mode),
      makhroj: formatScore(l.score_makhroj, school.grading_mode),
      notes: l.notes ?? "",
    }));

    if (format === "pdf") {
      const pdfBuffer = await renderToBuffer(
        RecapPdfDocument({
          schoolName: school.name,
          periodLabel,
          rows,
        })
      );
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="rekap-tahfidz-${periodLabel}.pdf"`,
        },
      });
    }

    const sheetRows = rows.map((r) => ({
      Tanggal: r.date,
      NIS: r.nis,
      "Nama Siswa": r.studentName,
      "Kelas/Kelompok": r.groupName,
      Kehadiran: r.attendance,
      "Ketekunan Setor": r.punctuality,
      "Jenis Setoran": r.logType || "-",
      Hafalan: r.memorization,
      Kelancaran: r.fluency,
      Tajwid: r.tajwid,
      Makhroj: r.makhroj,
      Catatan: r.notes,
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    XLSX.utils.book_append_sheet(wb, ws, "Rekap_Tahfidz");

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(ws);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="rekap-tahfidz-${periodLabel}.csv"`,
        },
      });
    }

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="rekap-tahfidz-${periodLabel}.xlsx"`,
      },
    });
  } catch (err) {
    console.error("[GET /api/export/recap]", err);
    return NextResponse.json(
      { message: "Gagal mengekspor laporan rekap." },
      { status: 500 }
    );
  }
}
