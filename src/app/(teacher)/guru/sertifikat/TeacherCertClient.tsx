"use client";

import React, { useState, useTransition } from "react";
import { Award, Download, Send } from "lucide-react";
import type { Certificate } from "@/types";
import { requestCertificateAction } from "@/app/(teacher)/guru/actions";
import { ACHIEVEMENT_TYPES } from "@/lib/quran-data";
import { CERT_STATUS_LABEL, formatShortDateId } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  inputClassName,
  labelClassName,
} from "@/components/ui";

interface StudentOption {
  id: string;
  nis: string;
  full_name: string;
  group_name: string;
}

export function TeacherCertClient({
  students,
  certificates,
}: {
  students: StudentOption[];
  certificates: Certificate[];
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [achievementType, setAchievementType] = useState<string>(
    ACHIEVEMENT_TYPES[0]
  );
  const [title, setTitle] = useState("Sertifikat Kelulusan Tahfidz Al-Qur'an");
  const [predicate, setPredicate] = useState("Mumtaz (A)");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await requestCertificateAction({
        student_id: studentId,
        title,
        achievement_type: achievementType,
        predicate_or_score: predicate,
      });
      setFeedback({
        type: res.success ? "success" : "error",
        message: res.message,
      });
    });
  }

  return (
    <div className="space-y-5">
      {feedback ? <Alert type={feedback.type} message={feedback.message} /> : null}

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Award className="h-5 w-5 text-amber-700" />
          <h3 className="text-base font-bold text-slate-900">
            Ajukan e-Sertifikat Siswa
          </h3>
        </div>

        {students.length === 0 ? (
          <p className="text-sm text-slate-500">
            Belum ada siswa aktif di kelompok Anda.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="c-student" className={labelClassName}>
                Pilih Siswa
              </label>
              <select
                id="c-student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className={inputClassName}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} — {s.group_name} ({s.nis})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="c-type" className={labelClassName}>
                Jenis Capaian
              </label>
              <select
                id="c-type"
                value={achievementType}
                onChange={(e) => setAchievementType(e.target.value)}
                className={inputClassName}
              >
                {ACHIEVEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="c-title" className={labelClassName}>
                Judul Sertifikat
              </label>
              <input
                id="c-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="c-pred" className={labelClassName}>
                Predikat / Nilai Akhir
              </label>
              <input
                id="c-pred"
                type="text"
                required
                placeholder="Contoh: Mumtaz (95) atau Jayyid Jiddan (A)"
                value={predicate}
                onChange={(e) => setPredicate(e.target.value)}
                className={inputClassName}
              />
            </div>

            <Button type="submit" disabled={isPending} className="w-full" size="lg">
              <Send className="h-4 w-4" />
              {isPending ? "Mengirim Pengajuan..." : "Ajukan ke Admin"}
            </Button>
          </form>
        )}
      </Card>

      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          Daftar Pengajuan Kelompok Saya
        </h3>
        {certificates.length === 0 ? (
          <EmptyState
            title="Belum ada pengajuan sertifikat"
            description="Ajukan sertifikat siswa yang telah menuntaskan target juz atau tasmi'."
          />
        ) : (
          certificates.map((c) => (
            <Card key={c.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {c.student?.full_name ?? "-"}
                  </p>
                  <p className="text-xs text-slate-600">
                    {c.achievement_type} &middot; Predikat:{" "}
                    <strong>{c.predicate_or_score}</strong>
                  </p>
                </div>
                <Badge
                  variant={
                    c.status === "published"
                      ? "emerald"
                      : c.status === "pending"
                        ? "amber"
                        : "neutral"
                  }
                >
                  {CERT_STATUS_LABEL[c.status]}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>
                  {c.certificate_number
                    ? `No: ${c.certificate_number}`
                    : `Diajukan ${formatShortDateId(c.created_at)}`}
                </span>
                {c.status === "published" ? (
                  <a
                    href={`/api/certificates/${c.id}/pdf`}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh PDF
                  </a>
                ) : null}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
