"use client";

import { useEffect } from "react";

type ToastProps = {
  message: string;
  variant?: "success" | "error";
  onDismiss: () => void;
};

export function Toast({ message, variant = "success", onDismiss }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [onDismiss, message]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-[9999] max-w-sm rounded-lg px-4 py-3 text-sm font-medium shadow-lg ring-1 ring-inset ${
        variant === "success"
          ? "bg-green-50 text-green-800 ring-green-200"
          : "bg-red-50 text-red-800 ring-red-200"
      }`}
    >
      <div className="flex items-start gap-3">
        <p className="flex-1">{message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-lg leading-none opacity-60 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          ×
        </button>
      </div>
    </div>
  );
}
