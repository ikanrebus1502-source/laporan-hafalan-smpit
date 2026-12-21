"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { Group, StaffUser } from "@/types";
import {
  deleteGroupAction,
  upsertGroupAction,
} from "@/app/(admin)/admin/actions";
import {
  Button,
  Card,
  EmptyState,
  inputClassName,
  labelClassName,
} from "@/components/ui";
import { useUiFeedback } from "@/components/providers/UiFeedbackProvider";

export function GroupsClient({
  groups: initialGroups,
  teachers,
}: {
  groups: Group[];
  teachers: Pick<StaffUser, "id" | "name">[];
}) {
  const router = useRouter();
  const { startProgress, doneProgress, showToast } = useUiFeedback();

  const [groups, setGroups] = useState<Group[]>(initialGroups);
  useEffect(() => {
    setGroups(initialGroups);
  }, [initialGroups]);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [academicYear, setAcademicYear] = useState("2026/2027");

  function resetForm() {
    setEditId(undefined);
    setName("");
    setTeacherId("");
    setAcademicYear("2026/2027");
  }

  function startEdit(g: Group) {
    setEditId(g.id);
    setName(g.name);
    setTeacherId(g.teacher_id ?? "");
    setAcademicYear(g.academic_year);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    startProgress();

    const matchedTeacher = teachers.find((t) => t.id === teacherId) ?? null;
    const prevGroups = groups;

    // Optimistic update instan
    if (editId) {
      setGroups((curr) =>
        curr.map((g) =>
          g.id === editId
            ? {
                ...g,
                name,
                teacher_id: teacherId || null,
                academic_year: academicYear,
                teacher: matchedTeacher
                  ? { id: matchedTeacher.id, name: matchedTeacher.name, username: "" }
                  : null,
              }
            : g
        )
      );
    } else {
      const tempGroup: Group = {
        id: `temp-${Date.now()}`,
        name,
        teacher_id: teacherId || null,
        academic_year: academicYear,
        teacher: matchedTeacher
          ? { id: matchedTeacher.id, name: matchedTeacher.name, username: "" }
          : null,
      };
      setGroups((curr) => [tempGroup, ...curr]);
    }

    try {
      const res = await upsertGroupAction({
        id: editId,
        name,
        teacher_id: teacherId || null,
        academic_year: academicYear,
      });
      if (!res.success) {
        setGroups(prevGroups);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        resetForm();
        router.refresh();
      }
    } catch {
      setGroups(prevGroups);
      showToast("error", "Gagal menyimpan data kelompok.");
    } finally {
      setSaving(false);
      doneProgress();
    }
  }

  async function handleDelete(id: string, groupName: string) {
    if (!window.confirm(`Hapus Kelas/Kelompok "${groupName}"?`)) return;
    setDeletingId(id);
    startProgress();

    // Optimistic delete instan (< 100ms di layar)
    const prevGroups = groups;
    setGroups((curr) => curr.filter((g) => g.id !== id));

    try {
      const res = await deleteGroupAction(id);
      if (!res.success) {
        setGroups(prevGroups);
        showToast("error", res.message);
      } else {
        showToast("success", res.message);
        router.refresh();
      }
    } catch {
      setGroups(prevGroups);
      showToast("error", "Gagal menghapus kelompok.");
    } finally {
      setDeletingId(null);
      doneProgress();
    }
  }

  return (
    <div className="space-y-6">
      <Card className="animate-modal-enter">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          {editId ? "Ubah Kelas / Kelompok" : "Tambah Kelas / Kelompok Baru"}
        </h3>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div>
            <label htmlFor="g-name" className={labelClassName}>
              Nama Kelas / Kelompok
            </label>
            <input
              id="g-name"
              type="text"
              required
              placeholder="Contoh: VII-A atau Kelompok Tahfidz 1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="g-teacher" className={labelClassName}>
              Guru Tahfidz Pengampu
            </label>
            <select
              id="g-teacher"
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className={inputClassName}
            >
              <option value="">-- Belum ditugaskan --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="g-year" className={labelClassName}>
              Tahun Ajaran
            </label>
            <input
              id="g-year"
              type="text"
              required
              placeholder="2026/2027"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className={inputClassName}
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap gap-2">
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
                  : "Tambah Kelompok"}
            </Button>
            {editId ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Batal Ubah
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {groups.length === 0 ? (
        <EmptyState
          title="Belum ada Kelas / Kelompok"
          description="Buat Kelas/Kelompok Tahfidz terlebih dahulu sebelum mengelompokkan siswa."
        />
      ) : (
        <>
          {/* Mobile Auto-Card View (< 768px) */}
          <div className="md:hidden space-y-3">
            {groups.map((g) => (
              <Card key={g.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-bold text-slate-900">
                      {g.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tahun Ajaran {g.academic_year}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-700">
                  Guru:{" "}
                  <strong className="font-semibold">
                    {g.teacher?.name ?? "Belum ditugaskan"}
                  </strong>
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(g)}
                  >
                    <Pencil className="h-4 w-4" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={deletingId === g.id}
                    onClick={() => handleDelete(g.id, g.name)}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    {deletingId === g.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    {deletingId === g.id ? "Menghapus..." : "Hapus"}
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
                    <th className="px-4 py-3 font-semibold">
                      Kelas / Kelompok
                    </th>
                    <th className="px-4 py-3 font-semibold">Guru Tahfidz</th>
                    <th className="px-4 py-3 font-semibold">Tahun Ajaran</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groups.map((g) => (
                    <tr
                      key={g.id}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {g.name}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {g.teacher?.name ?? (
                          <span className="text-slate-400 italic">
                            Belum ditugaskan
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {g.academic_year}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(g)}
                          >
                            <Pencil className="h-4 w-4" />
                            Ubah
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={deletingId === g.id}
                            onClick={() => handleDelete(g.id, g.name)}
                            aria-label={`Hapus ${g.name}`}
                          >
                            {deletingId === g.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-red-600" />
                            )}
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
