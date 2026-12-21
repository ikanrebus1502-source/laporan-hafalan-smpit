"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Silent Background Prefetcher:
 * Setelah halaman aktif selesai dirender, secara diam-diam mem-prefetch rute menu lain
 * saat browser idle agar perpindahan halaman berikutnya terasa instan (< 100ms).
 */
export function BackgroundPrefetcher({ routes }: { routes: readonly string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const prefetchedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const targets = routes.filter(
      (r) => r !== pathname && !prefetchedRef.current.has(r)
    );
    if (targets.length === 0) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const run = () => {
      targets.forEach((route, idx) => {
        const t = setTimeout(() => {
          if (cancelled) return;
          prefetchedRef.current.add(route);
          router.prefetch(route);
        }, idx * 140);
        timers.push(t);
      });
    };

    const idleWindow = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    if (typeof idleWindow.requestIdleCallback === "function") {
      idleId = idleWindow.requestIdleCallback(run, { timeout: 1200 });
    } else {
      fallbackTimer = setTimeout(run, 350);
    }

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      if (idleId !== null && typeof idleWindow.cancelIdleCallback === "function") {
        idleWindow.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer);
      }
    };
  }, [pathname, router, routes]);

  return null;
}
