"use client";

import React from "react";

export type MascotMood = "idle" | "looking" | "covering" | "error";

/**
 * Maskot "Hafidz Cilik" (SVG vektor tajam & ringan) terinspirasi gaya karakter ekspresif:
 * - variant="peeking": mengintip dari bawah kartu Welcome (cream)
 * - variant="header": wajah ekspresif di atas kartu Form Login (Royal Navy)
 *   yang melirik saat mengetik NIS/Email dan menutup mata saat mengetik PIN/Password.
 */
export function HafidzMascot({
  variant = "header",
  mood = "idle",
  lookX = 0,
}: {
  variant?: "peeking" | "header";
  mood?: MascotMood;
  lookX?: number;
}) {
  const clampedX = Math.max(-5, Math.min(5, lookX));
  const pupilY = mood === "looking" ? 4.5 : 0;
  const isCovering = mood === "covering";
  const isError = mood === "error";

  if (variant === "peeking") {
    return (
      <svg
        viewBox="0 0 320 145"
        className="w-full h-auto block select-none"
        aria-hidden="true"
      >
        {/* Badan / kepala bulat navy mengintip dari bawah */}
        <path
          d="M 10 145 C 18 66, 76 34, 160 34 C 244 34, 302 66, 310 145 Z"
          fill="#1D267D"
        />
        {/* Peci / kopiah mini emas-indigo di puncak kepala */}
        <path
          d="M 116 42 C 122 18, 198 18, 204 42 Z"
          fill="#131A5C"
        />
        <path
          d="M 122 36 Q 160 28 198 36"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Alis ramah */}
        <path
          d="M 88 64 Q 108 53 126 60"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 194 60 Q 212 53 232 64"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Mata Kiri */}
        <circle cx="112" cy="96" r="30" fill="#FFFFFF" />
        <circle cx="116" cy="98" r="16" fill="#0F172A" />
        <circle cx="110" cy="91" r="5.5" fill="#FFFFFF" />
        <circle cx="122" cy="103" r="2.5" fill="#FFFFFF" />

        {/* Mata Kanan */}
        <circle cx="208" cy="96" r="30" fill="#FFFFFF" />
        <circle cx="204" cy="98" r="16" fill="#0F172A" />
        <circle cx="198" cy="91" r="5.5" fill="#FFFFFF" />
        <circle cx="210" cy="103" r="2.5" fill="#FFFFFF" />

        {/* Senyum hangat */}
        <path
          d="M 148 124 Q 160 133 172 124"
          fill="none"
          stroke="#FDE68A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 280 150"
      className="w-56 sm:w-64 h-auto mx-auto block select-none"
      aria-hidden="true"
    >
      {/* Peci / kopiah khas SMPIT di atas dahi */}
      <path
        d="M 94 34 C 98 10, 182 10, 186 34 C 165 40, 115 40, 94 34 Z"
        fill="#131A5C"
        stroke="#3B5BDB"
        strokeWidth="1.5"
      />
      {/* Garis aksen emas pada peci */}
      <path
        d="M 101 27 Q 140 20 179 27"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Bintang kecil emas */}
      <circle cx="140" cy="18" r="2.6" fill="#FBBF24" />

      {/* Alis ekspresif */}
      <path
        d={
          isError
            ? "M 74 58 Q 92 64 108 54"
            : isCovering
              ? "M 74 52 Q 92 44 108 52"
              : "M 74 56 Q 92 46 110 53"
        }
        fill="none"
        stroke="#FBBF24"
        strokeWidth="5"
        strokeLinecap="round"
        className="transition-all duration-200"
      />
      <path
        d={
          isError
            ? "M 172 54 Q 188 64 206 58"
            : isCovering
              ? "M 172 52 Q 188 44 206 52"
              : "M 170 53 Q 188 46 206 56"
        }
        fill="none"
        stroke="#FBBF24"
        strokeWidth="5"
        strokeLinecap="round"
        className="transition-all duration-200"
      />

      {/* Mata Kiri */}
      <circle cx="96" cy="92" r="32" fill="#FFFFFF" />
      <g
        style={{
          transform: `translate(${clampedX}px, ${pupilY}px)`,
          transition: "transform 160ms ease-out",
        }}
      >
        <circle cx="96" cy="93" r="17" fill="#0F172A" />
        <circle cx="90" cy="86" r="5.5" fill="#FFFFFF" />
        <circle cx="102" cy="99" r="2.5" fill="#FFFFFF" />
      </g>

      {/* Mata Kanan */}
      <circle cx="184" cy="92" r="32" fill="#FFFFFF" />
      <g
        style={{
          transform: `translate(${clampedX}px, ${pupilY}px)`,
          transition: "transform 160ms ease-out",
        }}
      >
        <circle cx="184" cy="93" r="17" fill="#0F172A" />
        <circle cx="178" cy="86" r="5.5" fill="#FFFFFF" />
        <circle cx="190" cy="99" r="2.5" fill="#FFFFFF" />
      </g>

      {/* Kelopak / Penutup Mata saat mengetik PIN atau Password (Privasi!) */}
      <g
        style={{
          transform: isCovering ? "translateY(0px)" : "translateY(-66px)",
          opacity: isCovering ? 1 : 0,
          transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
        }}
      >
        <rect
          x="62"
          y="60"
          width="68"
          height="64"
          rx="32"
          fill="#2B3EB0"
          stroke="#FBBF24"
          strokeWidth="2.5"
        />
        <path
          d="M 80 94 Q 96 104 112 94"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        <rect
          x="150"
          y="60"
          width="68"
          height="64"
          rx="32"
          fill="#2B3EB0"
          stroke="#FBBF24"
          strokeWidth="2.5"
        />
        <path
          d="M 168 94 Q 184 104 200 94"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>

      {/* Mulut / Senyum ramah */}
      {isError ? (
        <path
          d="M 129 138 Q 140 130 151 138"
          fill="none"
          stroke="#FCA5A5"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M 128 134 Q 140 144 152 134"
          fill="none"
          stroke="#FDE68A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
