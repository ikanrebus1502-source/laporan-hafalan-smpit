import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-xl", className)}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-page-enter" aria-busy="true" aria-label="Memuat dashboard">
      {/* Greeting + Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64 sm:w-80" />
          <Skeleton className="h-4 w-56 sm:w-96" />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-32" />
          <Skeleton className="h-11 w-32" />
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#E4EAF6] bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-4 w-4 rounded-full" />
            </div>
            <div className="flex items-end justify-between">
              <div className="space-y-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3.5 w-28" />
              </div>
              <Skeleton className="h-9 w-20" />
            </div>
          </div>
        ))}
      </div>

      {/* 2 Middle Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-[#E4EAF6] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-5 w-52" />
              <Skeleton className="h-3.5 w-64" />
            </div>
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-44 w-full rounded-2xl" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E4EAF6] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-48" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-5 py-3">
            <Skeleton className="h-36 w-36 rounded-full shrink-0" />
            <div className="flex-1 w-full space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </div>

      {/* 3 Bottom Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#E4EAF6] bg-white p-5 space-y-3"
          >
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TablePageSkeleton() {
  return (
    <div className="space-y-6 animate-page-enter" aria-busy="true" aria-label="Memuat data halaman">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-72 sm:w-96" />
      </div>

      {/* Form / Filter Card Skeleton */}
      <div className="rounded-2xl border border-[#E4EAF6] bg-white p-5 space-y-4">
        <Skeleton className="h-5 w-44" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="h-11 w-40" />
      </div>

      {/* List / Table Skeleton */}
      <div className="rounded-2xl border border-[#E4EAF6] bg-white p-5 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0"
          >
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
              <div className="space-y-2 flex-1 max-w-md">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-9 w-24 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MobilePortalSkeleton() {
  return (
    <div className="space-y-4 animate-page-enter" aria-busy="true" aria-label="Memuat portal">
      <div className="rounded-2xl border border-[#E4EAF6] bg-white p-4 space-y-2.5">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-3.5 w-44" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#E4EAF6] bg-white p-4 space-y-2.5"
          >
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-3 w-24" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E4EAF6] bg-white p-4 space-y-3">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-32 w-full" />
        </div>
        <div className="rounded-2xl border border-[#E4EAF6] bg-white p-4 space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    </div>
  );
}
