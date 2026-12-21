"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, Save } from "lucide-react";
import type { School } from "@/types";
import {
  changeOwnPasswordAction,
  saveSchoolSettingsAction,
} from "@/app/(admin)/admin/actions";
import {
  Button,
  Card,
  inputClassName,
  labelClassName,
} from "@/components/ui";
import {
  FileUploadField,
  type FileUploadValue,
} from "@/components/ui/FileUploadField";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";

export function SettingsForm({ school }: { school: School }) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();
  const [saving, setSaving] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(true);

  const [name, setName] = useState(school.name);
  const [address, setAddress] = useState(school.address);
  const [leaderName, setLeaderName] = useState(school.leader_name);
  const [coordinatorName, setCoordinatorName] = useState(
    school.coordinator_name ?? "Koordinator Tahfidz"
  );
  const [gradingMode, setGradingMode] = useState<"numeric" | "predicate">(
    school.grading_mode
  );

  const [logo, setLogo] = useState<FileUploadValue>({
    url: school.logo_url ?? null,
    fileId: school.logo_file_id ?? null,
  });
  const [signature, setSignature] = useState<FileUploadValue>({
    url: school.signature_url ?? null,
    fileId: school.signature_file_id ?? null,
  });
  const [coordSignature, setCoordSignature] = useState<FileUploadValue>({
    url: school.coordinator_signature_url ?? null,
    fileId: school.coordinator_signature_file_id ?? null,
  });
  const [banner, setBanner] = useState<FileUploadValue>({
    url: school.banner_url ?? null,
    fileId: school.banner_file_id ?? null,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    startProgress();

    try {
      const res = await saveSchoolSettingsAction({
        name,
        address,
        leader_name: leaderName,
        coordinator_name: coordinatorName,
        grading_mode: gradingMode,
        logo_url: logo.url,
        logo_file_id: logo.fileId,
        signature_url: signature.url,
        signature_file_id: signature.fileId,
        coordinator_signature_url: coordSignature.url,
        coordinator_signature_file_id: coordSignature.fileId,
        banner_url: banner.url,
        banner_file_id: banner.fileId,
      });
      showToast(res.success ? "success" : "error", res.message);
      if (res.success) router.refresh();
    } catch {
      showToast("error", "Gagal menyimpan pengaturan sekolah.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPass(true);
    startProgress();
    try {
      const res = await changeOwnPasswordAction({
        newPassword,
        confirmPassword,
      });
      showToast(res.success ? "success" : "error", res.message);
      if (res.success) {
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      showToast("error", "Gagal mengubah password akun.");
    } finally {
      setChangingPass(false);
      doneProgress();
    }
  }

  return (
    <div className="space-y-6">
    <Card>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="name" className={labelClassName}>
            Nama Sekolah
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="address" className={labelClassName}>
            Alamat Sekolah
          </label>
          <textarea
            id="address"
            rows={2}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={`${inputClassName} min-h-[80px]`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="leader_name" className={labelClassName}>
              Nama Kepala Sekolah (TTD Kanan e-Sertifikat)
            </label>
            <input
              id="leader_name"
              type="text"
              required
              value={leaderName}
              onChange={(e) => setLeaderName(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="coord_name" className={labelClassName}>
              Nama Koordinator Tahfidz (TTD Kiri e-Sertifikat)
            </label>
            <input
              id="coord_name"
              type="text"
              required
              value={coordinatorName}
              onChange={(e) => setCoordinatorName(e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>

        <div>
          <label htmlFor="grading_mode" className={labelClassName}>
            Mode Skala Nilai Bacaan
          </label>
          <select
            id="grading_mode"
            value={gradingMode}
            onChange={(e) =>
              setGradingMode(e.target.value as "numeric" | "predicate")
            }
            className={inputClassName}
          >
            <option value="numeric">Angka (0–100)</option>
            <option value="predicate">Predikat (A / B / C / D)</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Form input nilai Guru Tahfidz dan tampilan Portal Orang Tua otomatis
            mengikuti mode ini.
          </p>
        </div>

        <div className="space-y-5 pt-4 border-t border-[#EEF2FF]">
          <FileUploadField
            label="Logo Sekolah (Dinamis di Login, Sidebar, Topbar & e-Sertifikat)"
            helperText="Pilih gambar PNG/JPG dari folder PC/HP. Otomatis dikompres & tersimpan ke Google Drive (lh3.googleusercontent.com)."
            category="school_logo"
            kind="image"
            preserveTransparency
            previewShape="circle"
            value={logo}
            onChange={setLogo}
          />

          <FileUploadField
            label="Tanda Tangan Digital Kepala Sekolah (PNG Transparan)"
            helperText="Tampil di sisi kanan bawah Pratinjau & hasil PDF e-Sertifikat A4 Landscape."
            category="school_signature"
            kind="image"
            preserveTransparency
            previewShape="wide"
            value={signature}
            onChange={setSignature}
          />

          <FileUploadField
            label="Tanda Tangan Digital Koordinator Tahfidz (PNG Transparan)"
            helperText="Tampil di sisi kiri bawah Pratinjau & hasil PDF e-Sertifikat A4 Landscape."
            category="school_coordinator_signature"
            kind="image"
            preserveTransparency
            previewShape="wide"
            value={coordSignature}
            onChange={setCoordSignature}
          />

          <FileUploadField
            label="Gambar Banner / Sampul Depan Website (Opsional)"
            helperText="Jika diisi, tampil sebagai visual sampul depan di Halaman Login & Kartu Info Admin."
            category="school_banner"
            kind="image"
            previewShape="wide"
            value={banner}
            onChange={setBanner}
          />
        </div>

        <div className="pt-2">
          <Button type="submit" disabled={saving} size="lg">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Menyimpan..." : "Simpan Pengaturan Sekolah"}
          </Button>
        </div>
      </form>
    </Card>

    <Card>
      <div className="flex items-center gap-2 mb-4">
        <KeyRound className="h-5 w-5 text-[#1D267D]" />
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Keamanan Akun — Ganti Password
          </h3>
          <p className="text-xs text-slate-500">
            Perbarui password login Admin Anda secara berkala.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleChangePassword}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        <div>
          <label htmlFor="new-pass" className={labelClassName}>
            Password Baru (min. 6 karakter)
          </label>
          <div className="relative">
            <input
              id="new-pass"
              type={showNewPass ? "text" : "password"}
              required
              minLength={6}
              autoComplete="off"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Masukkan password baru"
              className={`${inputClassName} pr-11 font-mono`}
            />
            <button
              type="button"
              onClick={() => setShowNewPass((s) => !s)}
              aria-label={
                showNewPass ? "Sembunyikan password" : "Tampilkan password"
              }
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-[#1D267D] hover:bg-[#EEF2FF] cursor-pointer"
            >
              {showNewPass ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="conf-pass" className={labelClassName}>
            Konfirmasi Password Baru
          </label>
          <div className="relative">
            <input
              id="conf-pass"
              type={showNewPass ? "text" : "password"}
              required
              minLength={6}
              autoComplete="off"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className={`${inputClassName} pr-11 font-mono`}
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="outline" disabled={changingPass}>
            {changingPass ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            {changingPass ? "Memperbarui..." : "Perbarui Password"}
          </Button>
        </div>
      </form>
    </Card>
    </div>
  );
}
