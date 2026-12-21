"use client";

import React, { useMemo, useState } from "react";
import type { GradingMode, MemorizationLog } from "@/types";
import { Badge, Card, EmptyState, inputClassName } from "@/components/ui";
import {
  formatDateId,
  formatScore,
  LOG_TYPE_LABEL,
} from "@/lib/utils";

export function ParentHistoryClient({
  logs,
  gradingMode,
}: {
  logs: MemorizationLog[];
  gradingMode: GradingMode;
}) {
  const [filterMonth, setFilterMonth] = useState("");
  const [filterType, setFilterType] = useState<"" | "ziyadah" | "murojaah">("");

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (!l.surah) return false;
      if (filterMonth && !l.log_date.startsWith(filterMonth)) return false;
      if (filterType && l.log_type !== filterType) return false;
      return true;
    });
  }, [logs, filterMonth, filterType]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        <input
          type="month"
          aria-label="Filter bulan"
          value={filterMonth}
          onChange={(e) => setFilterMonth(e.target.value)}
          className={inputClassName}
        />
        <select
          aria-label="Filter jenis setoran"
          value={filterType}
          onChange={(e) =>
            setFilterType(e.target.value as "" | "ziyadah" | "murojaah")
          }
          className={inputClassName}
        >
          <option value="">Semua Jenis</option>
          <option value="ziyadah">Ziyadah</option>
          <option value="murojaah">Muroja&apos;ah</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat setoran"
          description="Coba ubah filter bulan atau jenis setoran di atas."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((l) => (
            <Card key={l.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">
                    {formatDateId(l.log_date)}
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    Juz {l.juz} &middot; {l.surah}
                    {l.ayah_start
                      ? ` (Ayat ${l.ayah_start}–${l.ayah_end ?? l.ayah_start})`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {l.log_type ? (
                    <Badge variant="blue">{LOG_TYPE_LABEL[l.log_type]}</Badge>
                  ) : null}
                  <Badge variant={l.target_met ? "emerald" : "amber"}>
                    {l.target_met ? "Tercapai" : "Belum Tercapai"}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-lg bg-slate-50 px-2.5 py-2 text-center border border-slate-100">
                  <p className="text-[11px] text-slate-500">Kelancaran</p>
                  <p className="text-sm font-bold text-emerald-800">
                    {formatScore(l.score_fluency, gradingMode)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2 text-center border border-slate-100">
                  <p className="text-[11px] text-slate-500">Tajwid</p>
                  <p className="text-sm font-bold text-emerald-800">
                    {formatScore(l.score_tajwid, gradingMode)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2 text-center border border-slate-100">
                  <p className="text-[11px] text-slate-500">Makhroj</p>
                  <p className="text-sm font-bold text-emerald-800">
                    {formatScore(l.score_makhroj, gradingMode)}
                  </p>
                </div>
              </div>

              {l.notes ? (
                <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 px-3 py-2 text-xs text-slate-800">
                  <span className="font-semibold text-emerald-900">
                    Catatan Guru:{" "}
                  </span>
                  {l.notes}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
