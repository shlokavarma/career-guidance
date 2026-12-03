import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CheckCircle2, Info, RotateCcw, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'info' | 'warning';
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastContextValue {
  showToast: (
    message: string,
    options?: {
      tone?: 'success' | 'info' | 'warning';
      undoLabel?: string;
      onUndo?: () => void;
      durationMs?: number;
    }
  ) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      options?: {
        tone?: 'success' | 'info' | 'warning';
        undoLabel?: string;
        onUndo?: () => void;
        durationMs?: number;
      }
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const item: ToastItem = {
        id,
        message,
        tone: options?.tone ?? 'success',
        undoLabel: options?.undoLabel ?? 'Undo',
        onUndo: options?.onUndo,
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      const duration = options?.durationMs ?? (options?.onUndo ? 6000 : 3800);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="no-print fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 lg:bottom-6 z-50 flex flex-col gap-2 sm:max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white shadow-lg"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.tone === 'info' ? (
                <Info className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate font-medium">{toast.message}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.();
                    dismissToast(toast.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {toast.undoLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
