import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[#1D267D] text-white shadow-xs hover:bg-[#151C5E] active:bg-[#101548] disabled:bg-[#1D267D]/50",
    secondary:
      "bg-amber-600 text-white shadow-xs hover:bg-amber-700 active:bg-amber-800 disabled:bg-amber-400",
    outline:
      "border border-[#DCE3F2] bg-white text-slate-700 hover:bg-[#F3F6FC] active:bg-[#E8EEF9] disabled:opacity-50",
    danger:
      "bg-red-600 text-white hover:bg-red-700 active:bg-red-800 disabled:bg-red-400",
    ghost:
      "text-slate-700 hover:bg-[#EEF2FF] hover:text-[#1D267D] active:bg-[#E0E7FF] disabled:opacity-50",
  };

  const sizes = {
    sm: "min-h-[44px] px-3.5 text-sm",
    md: "min-h-[44px] px-4 text-sm sm:text-base",
    lg: "min-h-[48px] px-5 text-base",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D267D] focus-visible:ring-offset-2",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E4EAF6] bg-white p-4 sm:p-5 shadow-[0_2px_12px_rgba(29,38,125,0.04)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  variant = "neutral",
  className,
  children,
}: {
  variant?: "navy" | "emerald" | "amber" | "red" | "blue" | "neutral";
  className?: string;
  children: React.ReactNode;
}) {
  const styles = {
    navy: "bg-[#EEF2FF] text-[#1D267D] border-[#C7D2FE]",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    blue: "bg-sky-50 text-sky-700 border-sky-200",
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Alert({
  type = "info",
  message,
  className,
}: {
  type?: "success" | "error" | "warning" | "info";
  message: string;
  className?: string;
}) {
  const styles = {
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    error: "bg-red-50 border-red-200 text-red-800",
    warning: "bg-amber-50 border-amber-200 text-amber-900",
    info: "bg-[#EEF2FF] border-[#C7D2FE] text-[#1D267D]",
  };

  return (
    <div
      role="alert"
      className={cn(
        "rounded-xl border px-4 py-3 text-sm leading-relaxed",
        styles[type],
        className
      )}
    >
      {message}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center">
      <p className="text-base font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export const inputClassName =
  "w-full min-h-[44px] rounded-xl border border-[#DCE3F2] bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1D267D] focus:outline-none focus:ring-2 focus:ring-[#1D267D]/20 disabled:bg-slate-100 transition-colors";

export const labelClassName =
  "block text-sm font-semibold text-slate-700 mb-1.5";
