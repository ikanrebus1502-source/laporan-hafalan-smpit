"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import type { Group } from "@/types";
import { Card, inputClassName, labelClassName } from "@/components/ui";

export function AdminRecapClient({
  groups,
}: {
  groups: Pick<Group, "id" | "name" | "academic_year">[];
}) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [groupId, setGroupId] = useState("");
  const [logType, setLogType] = useState("");

  function buildUrl(format: "xlsx" | "csv" | "pdf"): string {
    const params = new URLSearchParams({ format });
    if (month) params.set("month", month);
    if (groupId) params.set("groupId", groupId);
    if (logType) params.set("logType", logType);
    return `/api/export/recap?${params.toString()}`;
  }

  return (
    <Card className="space-y-5 max-w-3xl">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="r-month" className={labelClassName}>
            Periode Bulan (kosongkan = semua)
          </label>
          <input
            id="r-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="r-group" className={labelClassName}>
            Kelas / Kelompok Tahfidz
          </label>
          <select
            id="r-group"
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className={inputClassName}
          >
            <option value="">Semua Kelas / Kelompok</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.academic_year})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="r-type" className={labelClassName}>
            Jenis Setoran
          </label>
          <select
            id="r-type"
            value={logType}
            onChange={(e) => setLogType(e.target.value)}
            className={inputClassName}
          >
            <option value="">Semua (Ziyadah &amp; Muroja&apos;ah)</option>
            <option value="ziyadah">Ziyadah saja</option>
            <option value="murojaah">Muroja&apos;ah saja</option>
          </select>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-3">
        <a
          href={buildUrl("xlsx")}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Unduh Excel (.xlsx)
        </a>
        <a
          href={buildUrl("csv")}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-700 bg-white px-4 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
        >
          <Download className="h-4 w-4" />
          Unduh CSV (.csv)
        </a>
        <a
          href={buildUrl("pdf")}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
        >
          <FileText className="h-4 w-4 text-amber-700" />
          Unduh PDF (A4 Landscape)
        </a>
      </div>
    </Card>
  );
}
