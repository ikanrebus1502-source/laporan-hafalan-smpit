"use client";

import React, { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, UserCheck, UserX } from "lucide-react";
import type { StaffUser } from "@/types";
import {
  createTeacherAction,
  updateTeacherAction,
} from "@/app/(admin)/admin/actions";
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

export function TeachersClient({
  initialTeachers,
}: {
  initialTeachers: StaffUser[];
}) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();

  const [teachers, setTeachers] = useState<StaffUser[]>(initialTeachers);
  useEffect(() => {
    setTeachers(initialTeachers);
  }, [initialTeachers]);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"teacher" | "admin">("teacher");
  const [isActive, setIsActive] = useState(true);
  const [avatar, setAvatar] = useState<FileUploadValue>({
    url: null,
    fileId: null,
  });

  function resetForm() {
    setEditId(null);
    setName("");
    setUsername("");
    setPassword("");
    setRole("teacher");
    setIsActive(true);
    setAvatar({ url: null, fileId: null });
  }

  function startEdit(u: StaffUser) {
    setEditId(u.id);
    setName(u.name);
    setUsername(u.username);
    setPassword("");
    setRole(u.role);
    setIsActive(u.is_active);
    setAvatar({ url: u.avatar_url ?? null, fileId: u.avatar_file_id ?? null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    startProgress();

    const prev = teachers;
    if (editId) {
      setTeachers((curr) =>
        curr.map((t) =>
          t.id === editId
            ? {
                ...t,
                name,
                role,
                is_active: isActive,
                avatar_url: avatar.url,
                avatar_file_id: avatar.fileId,
              }
            : t
        )
      );
    }

    try {
      const res = editId
        ? await updateTeacherAction({
            id: editId,
            name,
            role,
            is_active: isActive,
            avatar_url: avatar.url,
            avatar_file_id: avatar.fileId,
          })
        : await createTeacherAction({
            name,
            username,
            password,
            role,
            avatar_url: avatar.url,
            avatar_file_id: avatar.fileId,
          });

      if (!res.success) {
        setTeachers(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        resetForm();
        startTransition(() => {
          router.refresh();
        });
      }
    } catch {
      setTeachers(prev);
      showToast("error", "Gagal menyimpan data Guru Tahfidz.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  async function handleToggleActive(user: StaffUser) {
    setBusyId(user.id);
    startProgress();

    const prev = teachers;
    setTeachers((curr) =>
      curr.map((t) =>
        t.id === user.id ? { ...t, is_active: !user.is_active } : t
      )
    );

    try {
      const res = await updateTeacherAction({
        id: user.id,
        name: user.name,
        role: user.role,
        is_active: !user.is_active,
      });
      if (!res.success) {
        setTeachers(prev);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        startTransition(() => {
          router.refresh();
        });
      }
    } catch {
      setTeachers(prev);
      showToast("error", "Gagal mengubah status akun.");
    } finally {
      setBusyId(null);
      doneProgress();
    }
  }

  return (
    <div className="space-y-6">
      <Card className="animate-modal-enter">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          {editId
            ? "Ubah Profil & Foto Guru Tahfidz / Admin"
            : "Tambah Akun Guru Tahfidz / Admin"}
        </h3>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label htmlFor="t-name" className={labelClassName}>
              Nama Lengkap
            </label>
            <input
              id="t-name"
              type="text"
              required
              placeholder="Contoh: Ahmad Fauzi, S.Pd"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="t-username" className={labelClassName}>
              Username Login (tanpa spasi)
            </label>
            <input
              id="t-username"
              type="text"
              required
              disabled={Boolean(editId)}
              placeholder="Contoh: guru_fauzi"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))}
              className={inputClassName}
            />
          </div>
          {!editId ? (
            <div>
              <label htmlFor="t-pass" className={labelClassName}>
                Password Awal
              </label>
              <input
                id="t-pass"
                type="password"
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClassName}
              />
            </div>
          ) : null}
          <div>
            <label htmlFor="t-role" className={labelClassName}>
              Peran
            </label>
            <select
              id="t-role"
              value={role}
              onChange={(e) => setRole(e.target.value as "teacher" | "admin")}
              className={inputClassName}
            >
              <option value="teacher">Guru Tahfidz</option>
              <option value="admin">Admin / Koordinator</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <FileUploadField
              label="Foto Profil Guru / Admin (Opsional — Choose File)"
              helperText="Tersimpan otomatis di Google Drive (Gambar/Guru) dengan direct link lh3.googleusercontent.com."
              category="teacher_avatar"
              kind="image"
              previewShape="circle"
              value={avatar}
              onChange={setAvatar}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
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
                  : "Tambah Akun"}
            </Button>
            {editId ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Batal Ubah
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {teachers.length === 0 ? (
        <EmptyState
          title="Belum ada data Guru Tahfidz"
          description="Tambahkan akun Guru Tahfidz menggunakan formulir di atas."
        />
      ) : (
        <>
          {/* Mobile Auto-Card View (< 768px) */}
          <div className="md:hidden space-y-3">
            {teachers.map((u) => (
              <Card key={u.id} className="space-y-3">
                <div className="flex items-center gap-3">
                  {u.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={u.avatar_url}
                      alt={u.name}
                      className="h-11 w-11 rounded-full object-cover border border-[#DCE3F2] shrink-0"
                    />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2FF] text-sm font-bold text-[#1D267D] shrink-0">
                      {u.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {u.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      @{u.username}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={u.role === "admin" ? "amber" : "navy"}>
                    {u.role === "admin" ? "Admin" : "Guru Tahfidz"}
                  </Badge>
                  <Badge variant={u.is_active ? "emerald" : "red"}>
                    {u.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(u)}
                  >
                    <Pencil className="h-4 w-4" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === u.id}
                    onClick={() => handleToggleActive(u)}
                  >
                    {busyId === u.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : u.is_active ? (
                      <UserX className="h-4 w-4 text-red-600" />
                    ) : (
                      <UserCheck className="h-4 w-4 text-emerald-700" />
                    )}
                    {busyId === u.id
                      ? "Memproses..."
                      : u.is_active
                        ? "Nonaktifkan"
                        : "Aktifkan"}
                  </Button>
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
                    <th className="px-4 py-3 font-semibold">Nama</th>
                    <th className="px-4 py-3 font-semibold">Username</th>
                    <th className="px-4 py-3 font-semibold">Peran</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers.map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <div className="flex items-center gap-2.5">
                          {u.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={u.avatar_url}
                              alt={u.name}
                              className="h-8 w-8 rounded-full object-cover border border-[#DCE3F2] shrink-0"
                            />
                          ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#1D267D] shrink-0">
                              {u.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <span>{u.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        @{u.username}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.role === "admin" ? "amber" : "navy"}>
                          {u.role === "admin" ? "Admin" : "Guru Tahfidz"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.is_active ? "emerald" : "red"}>
                          {u.is_active ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(u)}
                          >
                            <Pencil className="h-4 w-4" />
                            Ubah
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyId === u.id}
                            onClick={() => handleToggleActive(u)}
                          >
                            {busyId === u.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : u.is_active ? (
                              <UserX className="h-4 w-4 text-red-600" />
                            ) : (
                              <UserCheck className="h-4 w-4 text-emerald-700" />
                            )}
                            {busyId === u.id
                              ? "Memproses..."
                              : u.is_active
                                ? "Nonaktifkan"
                                : "Aktifkan"}
                          </Button>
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
