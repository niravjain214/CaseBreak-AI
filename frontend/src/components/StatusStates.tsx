import { AlertTriangle, FileSearch, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--cb-border)] bg-[var(--cb-surface)] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cb-accent-bg)] text-[var(--cb-primary)]">
        <FileSearch className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[var(--cb-primary)]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--cb-text-muted)]">{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-8 text-sm text-[var(--cb-text-muted)]">
      <Loader2 className="h-4 w-4 animate-spin text-[var(--cb-primary)]" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cb-terra-solid)]/40 bg-[var(--cb-terra-bg)] px-4 py-3 text-sm text-[var(--cb-text)]"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--cb-terra-solid)]" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-[var(--cb-terra-fg)] underline hover:opacity-80"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
