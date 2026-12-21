"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, Download, Loader2, Pencil, Trash2, X } from "lucide-react";
import type { Certificate, School } from "@/types";
import {
  deleteCertificateAction,
  publishCertificateAction,
  updateCertificateDraftAction,
} from "@/app/(admin)/admin/actions";
import {
  CERT_STATUS_LABEL,
  formatDateId,
  formatShortDateId,
} from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  inputClassName,
  labelClassName,
} from "@/components/ui";
import {
  FileUploadField,
  type FileUploadValue,
} from "@/components/ui/FileUploadField";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";

export function AdminCertClient({
  certificates: initialCertificates,
  school,
}: {
  certificates: Certificate[];
  school: School;
}) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();
  const [certificates, setCertificates] =
    useState<Certificate[]>(initialCertificates);
  useEffect(() => {
    setCertificates(initialCertificates);
  }, [initialCertificates]);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Certificate | null>(null);
  const [editPdf, setEditPdf] = useState<FileUploadValue>({
    url: null,
    fileId: null,
  });
  const [preview, setPreview] = useState<Certificate | null>(null);

  function startEdit(c: Certificate) {
    setEditing(c);
    setEditPdf({ url: c.pdf_url ?? null, fileId: c.pdf_file_id ?? null });
  }

  async function handleSaveDraft(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title"));
    const achievement_type = String(fd.get("achievement_type"));
    const predicate_or_score = String(fd.get("predicate_or_score"));

    setSaving(true);
    startProgress();
    const prev = certificates;
    setCertificates((curr) =>
      curr.map((c) =>
        c.id === editing.id
          ? {
              ...c,
              title,
              achievement_type,
              predicate_or_score,
              pdf_url: editPdf.url,
              pdf_file_id: editPdf.fileId,
            }
          : c
      )
    );

    try {
      const res = await updateCertificateDraftAction({
        id: editing.id,
        title,
        achievement_type,
        predicate_or_score,
        pdf_url: editPdf.url,
        pdf_file_id: editPdf.fileId,
      });
      if (!res.success) {
        setCertificates(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        setEditing(null);
        router.refresh();
      }
    } catch {
      setCertificates(prev);
      showToast("error", "Gagal menyimpan pengajuan sertifikat.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  async function handlePublish(cert: Certificate) {
    if (
      !window.confirm(
        `Terbitkan e-Sertifikat untuk "${cert.student?.full_name}"? Nomor seri unik akan dikunci dan sertifikat langsung tampil di Portal Orang Tua.`
      )
    ) {
      return;
    }
    setBusyId(cert.id);
    startProgress();
    const prev = certificates;
    setCertificates((curr) =>
      curr.map((c) =>
        c.id === cert.id ? { ...c, status: "published" as const } : c
      )
    );

    try {
      const res = await publishCertificateAction(cert.id);
      if (!res.success) {
        setCertificates(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        router.refresh();
      }
    } catch {
      setCertificates(prev);
      showToast("error", "Gagal menerbitkan sertifikat.");
    } finally {
      setBusyId(null);
      doneProgress();
    }
  }

  async function handleDelete(cert: Certificate) {
    if (
      !window.confirm(
        `Hapus pengajuan sertifikat "${cert.student?.full_name}"?`
      )
    ) {
      return;
    }
    setBusyId(cert.id);
    startProgress();
    const prev = certificates;
    setCertificates((curr) => curr.filter((c) => c.id !== cert.id));

    try {
      const res = await deleteCertificateAction(cert.id);
      if (!res.success) {
        setCertificates(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        router.refresh();
      }
    } catch {
      setCertificates(prev);
      showToast("error", "Gagal menghapus pengajuan sertifikat.");
    } finally {
      setBusyId(null);
      doneProgress();
    }
  }

  return (
    <div className="space-y-5">
      {/* Pratinjau Sertifikat A4 Landscape (Identik dengan PDF) */}
      {preview ? (
        <Card className="border-[#C7D2FE] bg-[#F8FAFF] animate-modal-enter">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-[#1D267D]">
              Pratinjau e-Sertifikat (A4 Landscape)
            </h3>
            <button
              type="button"
              onClick={() => setPreview(null)}
              aria-label="Tutup pratinjau"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-[#EEF2FF] hover:text-[#1D267D] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[640px] rounded-2xl bg-[#1D267D] flex overflow-hidden shadow-md">
              {/* Margin kiri Royal Navy */}
              <div className="w-4 sm:w-6 bg-[#1D267D] shrink-0" />

              {/* Strip vertikal ornamen bunga */}
              <div className="w-16 sm:w-20 bg-[#FDFBF7] shrink-0 flex flex-col items-center justify-around py-3">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <svg
                    key={idx}
                    viewBox="0 0 64 56"
                    className="w-14 h-12"
                    aria-hidden="true"
                  >
                    <circle cx="40" cy="24" r="18" fill="#1D267D" />
                    <circle
                      cx="40"
                      cy="24"
                      r="14"
                      fill="none"
                      stroke="#FDFBF7"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M40 16 C42.5 20 42.5 22 40 24 C37.5 22 37.5 20 40 16 Z M40 32 C42.5 28 42.5 26 40 24 C37.5 26 37.5 28 40 32 Z M32 24 C36 21.5 38 21.5 40 24 C38 26.5 36 26.5 32 24 Z M48 24 C44 21.5 42 21.5 40 24 C42 26.5 44 26.5 48 24 Z"
                      fill="#FDFBF7"
                    />
                    <circle cx="40" cy="24" r="2" fill="#D97706" />
                    <circle cx="14" cy="44" r="2.6" fill="#1D267D" />
                    <circle cx="14" cy="38" r="1.8" fill="#1D267D" />
                    <circle cx="14" cy="50" r="1.8" fill="#1D267D" />
                    <circle cx="8" cy="44" r="1.8" fill="#1D267D" />
                    <circle cx="20" cy="44" r="1.8" fill="#1D267D" />
                  </svg>
                ))}
              </div>

              {/* Kartu utama cream melengkung */}
              <div className="flex-1 p-4 sm:p-6">
                <div className="relative rounded-2xl bg-[#FDFBF7] px-6 sm:px-8 py-6 text-center overflow-hidden space-y-3">
                  {/* Watermark logo halus */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={school.logo_url || "/logo-smpit.jpg"}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-52 h-52 object-contain opacity-[0.06]"
                  />

                  {/* Kop Sertifikat */}
                  <div className="relative z-10 flex items-center justify-between gap-3 pb-3 border-b-2 border-[#1D267D]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={school.logo_url || "/logo-smpit.jpg"}
                      alt="Logo Sekolah"
                      className="h-12 w-12 object-contain shrink-0"
                    />
                    <div className="flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D267D]">
                        PROGRAM TAHFIDZ AL-QUR&apos;AN
                      </p>
                      <p className="text-sm sm:text-base font-bold uppercase tracking-wide text-[#151C5E]">
                        {school.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {school.address}
                      </p>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={school.logo_url || "/logo-smpit.jpg"}
                      alt="Logo Sekolah"
                      className="h-12 w-12 object-contain shrink-0"
                    />
                  </div>

                  {/* Judul & Nomor */}
                  <div className="relative z-10 pt-1">
                    <h4 className="text-2xl sm:text-3xl font-extrabold tracking-widest text-[#1D267D] uppercase">
                      SERTIFIKAT
                    </h4>
                    <p className="text-xs font-bold text-slate-600 mt-0.5">
                      NOMOR :{" "}
                      {preview.certificate_number ?? "(Otomatis saat Terbit)"}
                    </p>
                  </div>

                  {/* Nama & Pita Capaian */}
                  <div className="relative z-10 py-2 space-y-2">
                    <p className="text-xs text-slate-600">
                      Sertifikat ini diberikan kepada:
                    </p>
                    <p className="text-2xl sm:text-3xl font-serif font-bold italic text-slate-900">
                      {preview.student?.full_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      NIS: {preview.student?.nis} &middot; Kelas / Kelompok:{" "}
                      {preview.student?.group?.name ?? "-"}
                    </p>
                    <p className="text-xs text-slate-600 pt-1">
                      Atas capaian dan kelulusannya pada:
                    </p>
                    <div className="inline-block bg-[#1D267D] px-6 py-2 rounded">
                      <p className="text-sm sm:text-base font-bold uppercase tracking-widest text-white">
                        {preview.achievement_type}
                      </p>
                    </div>
                    <p className="text-xs text-slate-700 max-w-lg mx-auto pt-1">
                      {preview.title} dengan predikat / nilai akhir{" "}
                      <strong className="text-amber-700">
                        {preview.predicate_or_score}
                      </strong>{" "}
                      yang diselenggarakan oleh {school.name}.
                    </p>
                  </div>

                  {/* Footer Tanda Tangan */}
                  <div className="relative z-10 grid grid-cols-2 gap-4 pt-4 text-xs text-slate-700">
                    <div className="flex flex-col items-center justify-end">
                      <p>Koordinator Tahfidz</p>
                      {school.coordinator_signature_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={school.coordinator_signature_url}
                          alt="Tanda Tangan Koordinator Tahfidz"
                          className="h-10 w-auto object-contain my-0.5"
                        />
                      ) : (
                        <div className="h-10" />
                      )}
                      <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 px-3">
                        {school.coordinator_name || "Koordinator Tahfidz"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {school.name}
                      </p>
                    </div>
                    <div className="flex flex-col items-center justify-end">
                      <p>
                        Jepara,{" "}
                        {formatDateId(
                          preview.issued_date ??
                            new Date().toISOString().slice(0, 10)
                        )}
                      </p>
                      <p>Mengetahui, Kepala Sekolah</p>
                      {school.signature_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={school.signature_url}
                          alt="Tanda Tangan Pimpinan"
                          className="h-10 w-auto object-contain my-0.5"
                        />
                      ) : (
                        <div className="h-10" />
                      )}
                      <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 px-3">
                        {school.leader_name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {school.name}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Form Edit sebelum terbit */}
      {editing ? (
        <Card className="border-[#C7D2FE] bg-[#F8FAFF] animate-modal-enter">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900">
              Ubah Data Pengajuan — {editing.student?.full_name}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-slate-200/70"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSaveDraft} className="space-y-3">
            <div>
              <label className={labelClassName}>Judul Sertifikat</label>
              <input
                name="title"
                type="text"
                required
                defaultValue={editing.title}
                className={inputClassName}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClassName}>Jenis Capaian</label>
                <input
                  name="achievement_type"
                  type="text"
                  required
                  defaultValue={editing.achievement_type}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className={labelClassName}>Predikat / Nilai Akhir</label>
                <input
                  name="predicate_or_score"
                  type="text"
                  required
                  defaultValue={editing.predicate_or_score}
                  className={inputClassName}
                />
              </div>
            </div>
            <FileUploadField
              label="Lampiran / Arsip PDF Sertifikat (Opsional — Choose File)"
              helperText="Tersimpan privat di Google Drive (Dokumen/Sertifikat/Tahun)."
              category="certificate_pdf"
              kind="document"
              value={editPdf}
              onChange={setEditPdf}
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Batal
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Tabel Daftar Sertifikat */}
      {certificates.length === 0 ? (
        <EmptyState
          title="Belum ada pengajuan e-Sertifikat"
          description="Pengajuan e-Sertifikat dari Guru Tahfidz akan muncul di sini untuk ditinjau dan diterbitkan."
        />
      ) : (
        <>
          {/* Mobile Auto-Card View (< 768px) */}
          <div className="md:hidden space-y-3">
            {certificates.map((c) => (
              <Card key={c.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {c.student?.full_name ?? "-"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {c.achievement_type} &middot; {c.predicate_or_score}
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
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreview(c)}
                    className="flex-1"
                  >
                    <Award className="h-4 w-4 text-amber-700" />
                    Pratinjau
                  </Button>
                  {c.status !== "published" ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === c.id}
                        onClick={() => handlePublish(c)}
                        className="flex-1"
                      >
                        {busyId === c.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Terbitkan
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(c)}
                        aria-label="Ubah pengajuan"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === c.id}
                        onClick={() => handleDelete(c)}
                        aria-label="Hapus pengajuan"
                      >
                        {busyId === c.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-red-600" />
                        )}
                      </Button>
                    </>
                  ) : (
                    <a
                      href={`/api/certificates/${c.id}/pdf`}
                      className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D267D] px-3.5 text-sm font-semibold text-white hover:bg-[#151C5E] transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      Unduh PDF
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* iPad & Desktop Table View (>= 768px) */}
          <Card className="hidden md:block p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFF] border-b border-[#E4EAF6] text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Siswa</th>
                    <th className="px-4 py-3 font-semibold">
                      Capaian &amp; Predikat
                    </th>
                    <th className="px-4 py-3 font-semibold">Nomor Seri</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {certificates.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {c.student?.full_name ?? "-"}
                        </p>
                        <p className="text-xs text-slate-500">
                          NIS: {c.student?.nis ?? "-"} &middot;{" "}
                          {c.student?.group?.name ?? "-"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {c.achievement_type}
                        </p>
                        <p className="text-xs text-slate-600">
                          Predikat: {c.predicate_or_score}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {c.certificate_number ?? (
                          <span className="italic text-slate-400">
                            Diajukan {formatShortDateId(c.created_at)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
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
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setPreview(c)}
                          >
                            <Award className="h-4 w-4 text-amber-700" />
                            Pratinjau
                          </Button>
                          {c.status !== "published" ? (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => startEdit(c)}
                                aria-label="Ubah pengajuan"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={busyId === c.id}
                                onClick={() => handlePublish(c)}
                              >
                                {busyId === c.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                                {busyId === c.id
                                  ? "Menerbitkan..."
                                  : "Terbitkan"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busyId === c.id}
                                onClick={() => handleDelete(c)}
                                aria-label="Hapus pengajuan"
                              >
                                {busyId === c.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                                ) : (
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                )}
                              </Button>
                            </>
                          ) : (
                            <a
                              href={`/api/certificates/${c.id}/pdf`}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1D267D] px-3.5 text-sm font-semibold text-white hover:bg-[#151C5E] transition-colors"
                            >
                              <Download className="h-4 w-4" />
                              PDF
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
