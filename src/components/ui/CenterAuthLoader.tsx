"use client";

import React from "react";

/**
 * Center Fullscreen Loading Overlay — KHUSUS digunakan untuk proses Login & Logout saja.
 */
export function CenterAuthLoader({
  visible,
  message,
  logoUrl = "/logo-smpit.jpg",
}: {
  visible: boolean;
  message: string;
  logoUrl?: string;
}) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm px-6 animate-modal-enter"
    >
      <div className="flex flex-col items-center rounded-3xl bg-white px-8 py-7 shadow-[0_20px_50px_rgba(29,38,125,0.28)] border border-[#E4EAF6] max-w-xs w-full text-center">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-4 border-[#EEF2FF]" />
          <span className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#1D267D] border-r-[#3B5BDB] animate-spin" />
          <div className="h-14 w-14 rounded-full bg-white p-1 overflow-hidden shadow-2xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Logo SMPIT Amal Insani Jepara"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
        </div>
        <p className="mt-4 text-base font-bold text-[#1D267D]">
          SMPIT Amal Insani Jepara
        </p>
        <p className="mt-1 text-sm font-medium text-slate-600">{message}</p>
      </div>
    </div>
  );
}
