"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import type { Group, Student } from "@/types";
import {
  createStudentAction,
  resetStudentPinAction,
  updateStudentAction,
} from "@/app/(admin)/admin/actions";
import {
  Alert,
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

interface ImportResult {
  success: boolean;
  message: string;
  created?: { nis: string; full_name: string; group_name: string; pin: string }[];
  errors?: { row: number; nis: string; reason: string }[];
}

export function StudentsClient({
  students: initialStudents,
  groups,
}: {
  students: Student[];
  groups: Pick<Group, "id" | "name" | "academic_year">[];
}) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();
  const [students, setStudents] = useState<Student[]>(initialStudents);
  useEffect(() => {
    setStudents(initialStudents);
  }, [initialStudents]);

  const [saving, setSaving] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [generatedPinInfo, setGeneratedPinInfo] = useState<{
    nis: string;
    fullName: string;
    pin: string;
  } | null>(null);

  // Filter
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("");

  // Form tambah / edit siswa
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [nis, setNis] = useState("");
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [parentName, setParentName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [status, setStatus] = useState<"active" | "graduated" | "inactive">("active");
  const [photo, setPhoto] = useState<FileUploadValue>({
    url: null,
    fileId: null,
  });

  // Impor Excel/CSV
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filterGroup && (s.group_id ?? "") !== filterGroup) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.parent_name.toLowerCase().includes(q)
      );
    });
  }, [students, search, filterGroup]);

  function resetForm() {
    setEditId(undefined);
    setNis("");
    setFullName("");
    setGender("L");
    setParentName("");
    setGroupId("");
    setStatus("active");
    setPhoto({ url: null, fileId: null });
  }

  function startEdit(s: Student) {
    setEditId(s.id);
    setNis(s.nis);
    setFullName(s.full_name);
    setGender(s.gender);
    setParentName(s.parent_name);
    setGroupId(s.group_id ?? "");
    setStatus(s.status);
    setPhoto({ url: s.photo_url ?? null, fileId: s.photo_file_id ?? null });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setGeneratedPinInfo(null);
    setSaving(true);
    startProgress();

    const prev = students;
    const matchedGroup = groups.find((g) => g.id === groupId) ?? null;

    if (editId) {
      setStudents((curr) =>
        curr.map((s) =>
          s.id === editId
            ? {
                ...s,
                nis,
                full_name: fullName,
                gender,
                parent_name: parentName,
                group_id: groupId || null,
                status,
                photo_url: photo.url,
                photo_file_id: photo.fileId,
                group: matchedGroup
                  ? {
                      id: matchedGroup.id,
                      name: matchedGroup.name,
                      academic_year: matchedGroup.academic_year,
                      teacher_id: null,
                    }
                  : null,
              }
            : s
        )
      );
    }

    try {
      if (editId) {
        const res = await updateStudentAction({
          id: editId,
          nis,
          full_name: fullName,
          gender,
          parent_name: parentName,
          group_id: groupId || null,
          status,
          photo_url: photo.url,
          photo_file_id: photo.fileId,
        });
        if (!res.success) {
          setStudents(prev);
          showToast("error", res.message);
        } else {
          showToast("success", res.message);
          resetForm();
          router.refresh();
        }
      } else {
        const res = await createStudentAction({
          nis,
          full_name: fullName,
          gender,
          parent_name: parentName,
          group_id: groupId || null,
          status,
          photo_url: photo.url,
          photo_file_id: photo.fileId,
        });
        if (!res.success) {
          showToast("error", res.message);
        } else {
          showToast("success", res.message);
          if (res.data) setGeneratedPinInfo(res.data);
          resetForm();
          router.refresh();
        }
      }
    } catch {
      setStudents(prev);
      showToast("error", "Gagal menyimpan data siswa.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  async function handleResetPin(s: Student) {
    if (
      !window.confirm(
        `Buat PIN baru untuk orang tua siswa "${s.full_name}" (${s.nis})? PIN lama tidak akan berlaku lagi.`
      )
    ) {
      return;
    }
    setFeedback(null);
    setGeneratedPinInfo(null);
    setResettingId(s.id);
    startProgress();
    try {
      const res = await resetStudentPinAction(s.id);
      if (!res.success) {
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        if (res.data) setGeneratedPinInfo(res.data);
      }
    } catch {
      showToast("error", "Gagal mereset PIN siswa.");
    } finally {
      setResettingId(null);
      doneProgress();
    }
  }

  async function handleImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("importFile") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file) {
      setImportResult({
        success: false,
        message: "Pilih file Excel (.xlsx) atau CSV terlebih dahulu.",
      });
      return;
    }

    setImporting(true);
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/import/students", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as ImportResult;
      setImportResult(json);
      if (json.success && json.created && json.created.length > 0) {
        router.refresh();
      }
      form.reset();
    } catch {
      setImportResult({
        success: false,
        message: "Gagal mengunggah file impor.",
      });
    } finally {
      setImporting(false);
    }
  }

  function printCredentialCards(
    rows: { nis: string; full_name: string; group_name?: string; pin: string }[]
  ) {
    const win = window.open("", "_blank", "width=840,height=640");
    if (!win) {
      showToast("error", "Popup diblokir browser. Izinkan popup untuk mencetak kartu.");
      return;
    }
    const cardsHtml = rows
      .map(
        (r) => `
      <div class="card">
        <div class="hd">
          <strong>SMPIT AMAL INSANI JEPARA</strong>
          <span>Kartu Akses Portal Orang Tua</span>
        </div>
        <div class="nm">${r.full_name}</div>
        ${r.group_name ? `<div class="gr">Kelas / Kelompok: ${r.group_name}</div>` : ""}
        <div class="cred">
          <div><small>NIS</small><strong>${r.nis}</strong></div>
          <div><small>PIN RAHASIA</small><strong class="pin">${r.pin}</strong></div>
        </div>
        <div class="ft">Buka Portal Orang Tua di HP, lalu masukkan NIS &amp; PIN di atas.</div>
      </div>`
      )
      .join("");

    win.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Kartu Akses Orang Tua — SMPIT Amal Insani Jepara</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 18px; color: #0f172a; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
  .card { border: 2px solid #1d267d; border-radius: 12px; padding: 14px; page-break-inside: avoid; }
  .hd { border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-bottom: 8px; display: flex; flex-direction: column; }
  .hd strong { font-size: 12px; color: #1d267d; letter-spacing: .5px; }
  .hd span { font-size: 10px; color: #475569; }
  .nm { font-size: 15px; font-weight: 700; }
  .gr { font-size: 11px; color: #475569; margin-top: 2px; }
  .cred { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; background: #eef2ff; border-radius: 8px; padding: 8px 10px; }
  .cred small { display: block; font-size: 9px; color: #475569; font-weight: 600; }
  .cred strong { font-family: monospace; font-size: 15px; color: #0f172a; }
  .cred strong.pin { color: #1d267d; letter-spacing: 1.5px; }
  .ft { font-size: 9.5px; color: #64748b; }
  @media print { body { margin: 8mm; } }
</style></head><body>
<div class="grid">${cardsHtml}</div>
<script>window.onload = function(){ window.print(); };</script>
</body></html>`);
    win.document.close();
  }

  function downloadImportedPinsCsv(
    rows: { nis: string; full_name: string; group_name: string; pin: string }[]
  ) {
    const header = "NIS,Nama Lengkap,Kelas/Kelompok,PIN Awal Orang Tua\n";
    const body = rows
      .map(
        (r) =>
          `"${r.nis}","${r.full_name.replace(/"/g, '""')}","${r.group_name.replace(/"/g, '""')}","${r.pin}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daftar-nis-pin-siswa-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {feedback ? <Alert type={feedback.type} message={feedback.message} /> : null}

      {generatedPinInfo ? (
        <div className="rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4 text-emerald-950">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Kredensial Login Orang Tua (Simpan &amp; Bagikan Manual)
          </p>
          <p className="mt-1 text-base font-bold">{generatedPinInfo.fullName}</p>
          <div className="mt-2 flex flex-wrap gap-4 text-sm">
            <span>
              NIS: <strong className="font-mono text-base">{generatedPinInfo.nis}</strong>
            </span>
            <span>
              PIN Baru:{" "}
              <strong className="font-mono text-lg bg-white px-2.5 py-0.5 rounded-md border border-emerald-300">
                {generatedPinInfo.pin}
              </strong>
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-emerald-800">
              Demi keamanan, PIN tidak disimpan dalam bentuk teks biasa. Jika lupa,
              gunakan tombol Reset PIN.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                printCredentialCards([
                  {
                    nis: generatedPinInfo.nis,
                    full_name: generatedPinInfo.fullName,
                    pin: generatedPinInfo.pin,
                  },
                ])
              }
            >
              Cetak Kartu NIS + PIN
            </Button>
          </div>
        </div>
      ) : null}

      {/* Form Tambah / Ubah Siswa */}
      <Card>
        <h3 className="text-base font-bold text-slate-900 mb-4">
          {editId ? "Ubah Data Siswa / Pindah Kelas" : "Tambah Siswa Baru"}
        </h3>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label htmlFor="s-nis" className={labelClassName}>
              NIS (Unik)
            </label>
            <input
              id="s-nis"
              type="text"
              required
              placeholder="Contoh: 2025001"
              value={nis}
              onChange={(e) => setNis(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="s-name" className={labelClassName}>
              Nama Lengkap Siswa
            </label>
            <input
              id="s-name"
              type="text"
              required
              placeholder="Nama lengkap siswa"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="s-gender" className={labelClassName}>
              Jenis Kelamin
            </label>
            <select
              id="s-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as "L" | "P")}
              className={inputClassName}
            >
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
            </select>
          </div>
          <div>
            <label htmlFor="s-parent" className={labelClassName}>
              Nama Orang Tua / Wali
            </label>
            <input
              id="s-parent"
              type="text"
              placeholder="Contoh: Bpk. Ahmad"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="s-group" className={labelClassName}>
              Kelas / Kelompok Tahfidz
            </label>
            <select
              id="s-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className={inputClassName}
            >
              <option value="">-- Belum masuk kelompok --</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.academic_year})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="s-status" className={labelClassName}>
              Status Siswa
            </label>
            <select
              id="s-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "active" | "graduated" | "inactive")
              }
              className={inputClassName}
            >
              <option value="active">Aktif</option>
              <option value="graduated">Lulus</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <FileUploadField
              label="Foto Profil Siswa (Opsional — Choose File)"
              helperText="Otomatis dikompres & disimpan ke Google Drive (Gambar/Siswa)."
              category="student_photo"
              kind="image"
              previewShape="circle"
              value={photo}
              onChange={setPhoto}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {saving
                ? "Menyimpan..."
                : editId
                  ? "Simpan Perubahan"
                  : "Simpan Siswa & Buat PIN"}
            </Button>
            {editId ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Batal Ubah
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {/* Impor Massal Excel / CSV */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Impor Massal Data Siswa (Excel / CSV)
            </h3>
            <p className="text-xs text-slate-500">
              Unggah file sesuai template untuk menambahkan banyak siswa beserta
              PIN awal secara otomatis.
            </p>
          </div>
          <a
            href="/api/import/students"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-emerald-700 px-3.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            Unduh Template Excel
          </a>
        </div>

        <form onSubmit={handleImport} className="flex flex-col sm:flex-row gap-3">
          <input
            name="importFile"
            type="file"
            accept=".xlsx,.xls,.csv"
            className="flex-1 block text-sm text-slate-600 file:mr-3 file:min-h-[44px] file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:text-sm file:font-semibold file:text-slate-800 hover:file:bg-slate-200"
          />
          <Button type="submit" disabled={importing} variant="secondary">
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {importing ? "Memproses..." : "Unggah & Impor"}
          </Button>
        </form>

        {importResult ? (
          <div className="mt-4 space-y-3">
            <Alert
              type={importResult.success ? "success" : "error"}
              message={importResult.message}
            />
            {importResult.created && importResult.created.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3">
                <p className="text-sm text-emerald-900 font-medium">
                  {importResult.created.length} siswa berhasil diimpor. Unduh
                  daftar NIS &amp; PIN sekarang untuk dibagikan ke orang tua.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => downloadImportedPinsCsv(importResult.created!)}
                  >
                    <Download className="h-4 w-4" />
                    Unduh CSV
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => printCredentialCards(importResult.created!)}
                  >
                    Cetak Kartu NIS + PIN
                  </Button>
                </div>
              </div>
            ) : null}
            {importResult.errors && importResult.errors.length > 0 ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <p className="font-semibold mb-1.5">
                  Ringkasan Baris Gagal ({importResult.errors.length} baris):
                </p>
                <ul className="list-disc pl-5 space-y-1 max-h-40 overflow-y-auto">
                  {importResult.errors.map((err, idx) => (
                    <li key={idx}>
                      Baris {err.row} (NIS: {err.nis}): {err.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* Filter & Daftar Siswa */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama siswa, NIS, atau orang tua..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputClassName} pl-9`}
            />
          </div>
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            className={`${inputClassName} sm:w-56`}
          >
            <option value="">Semua Kelas / Kelompok</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Tidak ada data siswa"
              description="Tambahkan siswa baru atau ubah kata kunci pencarian Anda."
            />
          </div>
        ) : (
          <>
            {/* Mobile Auto-Card View (< 768px) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredStudents.map((s) => (
                <div key={s.id} className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {s.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.photo_url}
                        alt={s.full_name}
                        className="h-11 w-11 rounded-full object-cover border border-[#DCE3F2] shrink-0"
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2FF] text-sm font-bold text-[#1D267D] shrink-0">
                        {s.full_name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {s.full_name}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          ({s.gender})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        NIS: <span className="font-mono">{s.nis}</span> &middot;{" "}
                        {s.group?.name ?? "Belum ada kelompok"}
                      </p>
                      {s.parent_name ? (
                        <p className="text-xs text-slate-500 truncate">
                          Wali: {s.parent_name}
                        </p>
                      ) : null}
                    </div>
                    <Badge
                      variant={
                        s.status === "active"
                          ? "emerald"
                          : s.status === "graduated"
                            ? "blue"
                            : "red"
                      }
                    >
                      {s.status === "active"
                        ? "Aktif"
                        : s.status === "graduated"
                          ? "Lulus"
                          : "Nonaktif"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => startEdit(s)}
                    >
                      <Pencil className="h-4 w-4" />
                      Ubah
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={resettingId === s.id}
                      onClick={() => handleResetPin(s)}
                    >
                      {resettingId === s.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
                      ) : (
                        <KeyRound className="h-4 w-4 text-amber-700" />
                      )}
                      {resettingId === s.id ? "Mereset..." : "Reset PIN"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* iPad & Desktop Table View (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFF] border-b border-[#E4EAF6] text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">NIS</th>
                    <th className="px-4 py-3 font-semibold">Nama Siswa</th>
                    <th className="px-4 py-3 font-semibold">
                      Kelas / Kelompok
                    </th>
                    <th className="px-4 py-3 font-semibold">Orang Tua</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {s.nis}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          {s.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={s.photo_url}
                              alt={s.full_name}
                              className="h-8 w-8 rounded-full object-cover border border-[#DCE3F2] shrink-0"
                            />
                          ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#1D267D] shrink-0">
                              {s.full_name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <div>
                            <span>{s.full_name}</span>{" "}
                            <span className="text-xs font-normal text-slate-500">
                              ({s.gender})
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {s.group?.name ?? (
                          <span className="text-slate-400 italic">
                            Belum ada
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {s.parent_name || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            s.status === "active"
                              ? "emerald"
                              : s.status === "graduated"
                                ? "blue"
                                : "red"
                          }
                        >
                          {s.status === "active"
                            ? "Aktif"
                            : s.status === "graduated"
                              ? "Lulus"
                              : "Nonaktif"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(s)}
                          >
                            <Pencil className="h-4 w-4" />
                            Ubah
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={resettingId === s.id}
                            onClick={() => handleResetPin(s)}
                          >
                            {resettingId === s.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
                            ) : (
                              <KeyRound className="h-4 w-4 text-amber-700" />
                            )}
                            {resettingId === s.id ? "Mereset..." : "Reset PIN"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
