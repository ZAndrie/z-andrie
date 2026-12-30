"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type AdminToastType = "success" | "error" | "info";

export interface AdminToastInput {
  type?: AdminToastType;
  title: string;
  description?: string;
  durationMs?: number;
}

interface AdminToastRecord {
  id: string;
  type: AdminToastType;
  title: string;
  description?: string;
  durationMs: number;
}

interface AdminToastContextValue {
  notify: (input: AdminToastInput) => string;
  success: (title: string, description?: string, durationMs?: number) => string;
  error: (title: string, description?: string, durationMs?: number) => string;
  info: (title: string, description?: string, durationMs?: number) => string;
  dismiss: (id: string) => void;
}

const DEFAULT_DURATION: Record<AdminToastType, number> = {
  success: 4200,
  info: 4800,
  error: 6200,
};

const MAX_TOASTS = 4;

const NOOP_TOAST: AdminToastContextValue = {
  notify: () => "",
  success: () => "",
  error: () => "",
  info: () => "",
  dismiss: () => {},
};

const AdminToastContext = createContext<AdminToastContextValue>(NOOP_TOAST);

export function useAdminToast(): AdminToastContextValue {
  return useContext(AdminToastContext);
}

function AdminToastCard({
  toast,
  onRemove,
}: {
  toast: AdminToastRecord;
  onRemove: (id: string) => void;
}) {
  const [closing, setClosing] = useState(false);
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef<number>(toast.durationMs);
  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerDismiss = useCallback(() => {
    if (closing) return;
    setClosing(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    closeTimerRef.current = setTimeout(() => {
      onRemove(toast.id);
    }, 180);
  }, [closing, onRemove, toast.id]);

  useEffect(() => {
    if (closing || paused) return;

    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      triggerDismiss();
    }, Math.max(remainingRef.current, 120));

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [closing, paused, triggerDismiss]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handlePause = () => {
    if (closing || paused) return;
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    setPaused(true);
  };

  const handleResume = () => {
    if (closing || !paused) return;
    setPaused(false);
  };

  const isSuccess = toast.type === "success";
  const isError = toast.type === "error";

  const surfaceClass = isSuccess
    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] border-[var(--inverse-bg)]"
    : isError
    ? "bg-[var(--bg)] text-[var(--fg)] border-red-500/75"
    : "bg-[var(--bg)] text-[var(--fg)] border-[var(--border-strong)]";

  const descriptionClass = isSuccess
    ? "text-[var(--inverse-fg)]/75"
    : isError
    ? "text-red-600 dark:text-red-400"
    : "text-[var(--muted)]";

  const iconClass = isSuccess
    ? "text-[var(--inverse-fg)]"
    : isError
    ? "text-red-600 dark:text-red-400"
    : "text-[var(--fg)]";

  const closeBtnClass = isSuccess
    ? "text-[var(--inverse-fg)]/65 hover:text-[var(--inverse-fg)]"
    : "text-[var(--muted)] hover:text-[var(--fg)]";

  const barClass = isSuccess
    ? "bg-[var(--inverse-fg)]/35"
    : isError
    ? "bg-red-500/75"
    : "bg-[var(--fg)]/35";

  return (
    <div
      role={isError ? "alert" : "status"}
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocus={handlePause}
      onBlur={handleResume}
      className={`pointer-events-auto relative rounded-2xl overflow-hidden border shadow-[0_14px_34px_rgba(0,0,0,0.16)] transition-[opacity,transform] duration-200 ease-out ${surfaceClass} ${
        closing ? "opacity-0 translate-y-1.5 scale-[0.98]" : "admin-toast-enter"
      }`}
    >
      <div className="px-4 py-3.5 pr-3 flex items-start gap-3">
        <span className={`shrink-0 mt-0.5 ${iconClass}`} aria-hidden="true">
          {isSuccess ? (
            <CheckCircle2 size={16} strokeWidth={1.8} />
          ) : isError ? (
            <AlertCircle size={16} strokeWidth={1.8} />
          ) : (
            <Info size={16} strokeWidth={1.8} />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium leading-snug tracking-[-0.01em]">
            {toast.title}
          </p>
          {toast.description && (
            <p className={`text-[12px] leading-relaxed mt-0.5 break-words ${descriptionClass}`}>
              {toast.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={triggerDismiss}
          aria-label="Dismiss notification"
          className={`shrink-0 p-1 -mt-0.5 transition-colors cursor-pointer ${closeBtnClass}`}
        >
          <X size={14} />
        </button>
      </div>

      {/* Slim editorial progress bar */}
      <div
        aria-hidden="true"
        className={`admin-toast-progress h-[2px] w-full origin-left ${barClass}`}
        style={{
          animationDuration: `${toast.durationMs}ms`,
          animationPlayState: paused ? "paused" : "running",
        }}
      />
    </div>
  );
}

export function AdminToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<AdminToastRecord[]>([]);
  const seqRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((input: AdminToastInput) => {
    const type: AdminToastType = input.type ?? "info";
    const id = `toast-${Date.now()}-${++seqRef.current}`;
    const durationMs = input.durationMs ?? DEFAULT_DURATION[type];
    const record: AdminToastRecord = {
      id,
      type,
      title: input.title,
      description: input.description,
      durationMs,
    };

    setToasts((prev) => [...prev.slice(-(MAX_TOASTS - 1)), record]);
    return id;
  }, []);

  const success = useCallback(
    (title: string, description?: string, durationMs?: number) =>
      notify({ type: "success", title, description, durationMs }),
    [notify]
  );

  const error = useCallback(
    (title: string, description?: string, durationMs?: number) =>
      notify({ type: "error", title, description, durationMs }),
    [notify]
  );

  const info = useCallback(
    (title: string, description?: string, durationMs?: number) =>
      notify({ type: "info", title, description, durationMs }),
    [notify]
  );

  const value = useMemo<AdminToastContextValue>(
    () => ({ notify, success, error, info, dismiss }),
    [notify, success, error, info, dismiss]
  );

  return (
    <AdminToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions removals"
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[1200] flex flex-col gap-2.5 w-[min(380px,calc(100vw-2rem))] pointer-events-none"
      >
        {toasts.map((toast) => (
          <AdminToastCard key={toast.id} toast={toast} onRemove={dismiss} />
        ))}
      </div>
    </AdminToastContext.Provider>
  );
}
