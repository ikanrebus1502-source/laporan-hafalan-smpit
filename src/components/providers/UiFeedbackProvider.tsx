"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { TopProgressBar } from "@/components/ui/TopProgressBar";
import { CenterAuthLoader } from "@/components/ui/CenterAuthLoader";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface UiFeedbackContextValue {
  startProgress: () => void;
  doneProgress: () => void;
  showToast: (type: ToastType, message: string) => void;
  showAuthLoader: (message: string, logoUrl?: string) => void;
  hideAuthLoader: () => void;
}

const UiFeedbackContext = createContext<UiFeedbackContextValue | null>(null);

export function useUiFeedback(): UiFeedbackContextValue {
  const ctx = useContext(UiFeedbackContext);
  if (!ctx) {
    throw new Error("useUiFeedback harus digunakan di dalam UiFeedbackProvider.");
  }
  return ctx;
}

export function UiFeedbackProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [progressActive, setProgressActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);

  const [authLoader, setAuthLoader] = useState<{
    visible: boolean;
    message: string;
    logoUrl?: string;
  }>({ visible: false, message: "" });

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (hideRef.current) {
      clearTimeout(hideRef.current);
      hideRef.current = null;
    }
  }, []);

  const startProgress = useCallback(() => {
    clearTimers();
    setProgressActive(true);
    setProgress(18);
    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return 90;
        const step = prev < 50 ? 12 : prev < 75 ? 6 : 2;
        return Math.min(90, prev + step);
      });
    }, 180);
  }, [clearTimers]);

  const doneProgress = useCallback(() => {
    clearTimers();
    setProgress(100);
    hideRef.current = setTimeout(() => {
      setProgressActive(false);
      setProgress(0);
    }, 260);
  }, [clearTimers]);

  // Otomatis selesaikan TopProgressBar & CenterAuthLoader saat navigasi rute selesai
  useEffect(() => {
    doneProgress();
    setAuthLoader((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, [pathname, doneProgress]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const showToast = useCallback((type: ToastType, message: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showAuthLoader = useCallback((message: string, logoUrl?: string) => {
    setAuthLoader({ visible: true, message, logoUrl });
  }, []);

  const hideAuthLoader = useCallback(() => {
    setAuthLoader((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <UiFeedbackContext.Provider
      value={{
        startProgress,
        doneProgress,
        showToast,
        showAuthLoader,
        hideAuthLoader,
      }}
    >
      <TopProgressBar active={progressActive} progress={progress} />
      <CenterAuthLoader
        visible={authLoader.visible}
        message={authLoader.message}
        logoUrl={authLoader.logoUrl}
      />

      {children}

      {/* Floating Toast Container */}
      {toasts.length > 0 ? (
        <div
          aria-live="polite"
          className="fixed top-4 right-4 z-[110] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg animate-toast-in ${
                t.type === "success"
                  ? "bg-white border-emerald-200 text-emerald-950"
                  : t.type === "error"
                    ? "bg-white border-red-200 text-red-900"
                    : "bg-white border-[#C7D2FE] text-[#1D267D]"
              }`}
            >
              {t.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : t.type === "error" ? (
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="h-5 w-5 text-[#1D267D] shrink-0 mt-0.5" />
              )}
              <p className="flex-1 leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Tutup notifikasi"
                className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </UiFeedbackContext.Provider>
  );
}
