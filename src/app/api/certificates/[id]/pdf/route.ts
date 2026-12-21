import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getCurrentStaff, getSchoolSettings } from "@/lib/auth/guards";
import { getParentSession } from "@/lib/auth/parent-session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { CertificatePdfDocument } from "@/lib/pdf/CertificatePdf";
import { formatDateId } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const staff = await getCurrentStaff();
    const parentSession = staff ? null : await getParentSession();

    if (!staff && !parentSession) {
      return NextResponse.json(
        { message: "Silakan masuk terlebih dahulu untuk mengunduh e-Sertifikat." },
        { status: 401 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data: cert } = await admin
      .from("certificates")
      .select(
        "*, student:students(id, nis, full_name, group_id, group:groups(id, name, teacher_id))"
      )
      .eq("id", id)
      .single();

    if (!cert) {
      return NextResponse.json(
        { message: "Sertifikat tidak ditemukan." },
        { status: 404 }
      );
    }

    const student = cert.student as unknown as {
      id: string;
      nis: string;
      full_name: string;
      group_id: string | null;
      group: { id: string; name: string; teacher_id: string | null } | null;
    } | null;

    if (!student) {
      return NextResponse.json(
        { message: "Data siswa pada sertifikat tidak ditemukan." },
        { status: 404 }
      );
    }

    // Cek otorisasi ketat
    if (parentSession) {
      if (student.id !== parentSession.studentId) {
        return NextResponse.json(
          { message: "Anda tidak memiliki izin mengakses sertifikat siswa lain." },
          { status: 403 }
        );
      }
      if (cert.status !== "published") {
        return NextResponse.json(
          { message: "Sertifikat ini belum diterbitkan oleh Admin." },
          { status: 403 }
        );
      }
    } else if (staff && staff.role === "teacher") {
      if (student.group?.teacher_id !== staff.id) {
        return NextResponse.json(
          { message: "Anda hanya dapat mengakses sertifikat siswa kelompok Anda." },
          { status: 403 }
        );
      }
    }

    const school = await getSchoolSettings();
    const resolveAsset = (url: string | null | undefined, fallbackLocal?: string): string | null => {
      if (url && url.startsWith("http")) return url;
      if (url && url.startsWith("/")) {
        return path.join(process.cwd(), "public", url.replace(/^\/+/, ""));
      }
      return fallbackLocal ? path.join(process.cwd(), "public", fallbackLocal) : null;
    };

    const resolvedLogoUrl = resolveAsset(school.logo_url, "logo-smpit.jpg");
    const resolvedSignatureUrl = resolveAsset(school.signature_url);
    const resolvedCoordSignatureUrl = resolveAsset(
      school.coordinator_signature_url
    );

    const pdfBuffer = await renderToBuffer(
      CertificatePdfDocument({
        schoolName: school.name,
        schoolAddress: school.address,
        logoUrl: resolvedLogoUrl,
        leaderName: school.leader_name,
        signatureUrl: resolvedSignatureUrl,
        coordinatorName: school.coordinator_name || "Koordinator Tahfidz",
        coordinatorSignatureUrl: resolvedCoordSignatureUrl,
        certificateNumber:
          (cert.certificate_number as string | null) ?? "PRATINJAU",
        title: cert.title as string,
        studentName: student.full_name,
        studentNis: student.nis,
        groupName: student.group?.name ?? "-",
        achievementType: cert.achievement_type as string,
        predicateOrScore: cert.predicate_or_score as string,
        issuedDateFormatted: formatDateId(
          (cert.issued_date as string | null) ??
            new Date().toISOString().slice(0, 10)
        ),
      })
    );

    const safeName = student.full_name
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .toLowerCase();

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="sertifikat-tahfidz-${safeName}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[GET /api/certificates/[id]/pdf]", err);
    return NextResponse.json(
      { message: "Gagal membuat dokumen PDF sertifikat." },
      { status: 500 }
    );
  }
}
