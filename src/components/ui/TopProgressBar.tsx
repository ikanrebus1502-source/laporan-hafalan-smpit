"use client";

import React from "react";

export function TopProgressBar({
  active,
  progress,
}: {
  active: boolean;
  progress: number;
}) {
  if (!active && progress === 0) return null;

  return (
    <div
      role="progressbar"
      aria-label="Memuat data"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="fixed top-0 inset-x-0 z-[100] h-[3.5px] pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-[#1D267D] via-[#3B5BDB] to-[#F59E0B] animate-progress-shimmer shadow-[0_0_10px_rgba(29,38,125,0.55)] transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${Math.min(100, Math.max(0, progress))}%`,
          opacity: active || progress < 100 ? 1 : 0,
        }}
      />
    </div>
  );
}
