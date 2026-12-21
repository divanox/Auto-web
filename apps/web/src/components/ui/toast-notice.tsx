'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastNotice {
  kind: 'ok' | 'err';
  text: string;
}

export function FloatingToast({
  toast,
  onDismiss,
}: {
  toast: ToastNotice | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-md border px-3.5 py-2.5 shadow-sm flex items-center gap-2.5 text-xs font-medium ${
        toast.kind === 'ok'
          ? 'border-border bg-foreground text-background'
          : 'border-[#FECACA] bg-status-suspended-bg text-status-suspended-text'
      }`}
    >
      {toast.kind === 'ok' ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="flex-1 min-w-0 leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="opacity-70 hover:opacity-100 shrink-0"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
