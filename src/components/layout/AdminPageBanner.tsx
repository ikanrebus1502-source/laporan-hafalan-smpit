import React from "react";

export function AdminPageBanner({
  eyebrow,
  title,
  description,
  badge,
}: {
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#131A5C] via-[#1D267D] to-[#2B3EB0] px-5 py-5 sm:px-6 sm:py-6 text-white shadow-[0_12px_28px_-10px_rgba(29,38,125,0.4)] animate-fade-up">
      <svg
        aria-hidden="true"
        className="absolute -right-8 -top-10 h-44 w-44 text-white/[0.06] pointer-events-none"
        viewBox="0 0 160 160"
        fill="none"
      >
        <circle cx="80" cy="80" r="68" stroke="currentColor" strokeWidth="1.5" />
        <rect
          x="38"
          y="38"
          width="84"
          height="84"
          stroke="currentColor"
          strokeWidth="1.5"
          transform="rotate(45 80 80)"
        />
      </svg>

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-fluid-title font-bold text-white tracking-tight">
            {title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-indigo-100/90 max-w-2xl leading-relaxed">
            {description}
          </p>
        </div>
        {badge ? (
          <span className="self-start sm:self-center inline-flex items-center rounded-full bg-white/15 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white shrink-0">
            {badge}
          </span>
        ) : null}
      </div>
    </section>
  );
}
