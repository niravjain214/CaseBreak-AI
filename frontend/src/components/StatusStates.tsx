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
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      <FileSearch className="h-8 w-8 text-slate-400" />
      <h3 className="mt-3 text-sm font-semibold text-[#0B1F33]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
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
    <div className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white p-8 text-sm text-slate-600">
      <Loader2 className="h-4 w-4 animate-spin text-[#147D76]" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-lg border border-[#D49A32]/50 bg-[#D49A32]/10 px-4 py-3 text-sm text-[#0B1F33]"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-[#D49A32]" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-xs font-medium underline">
          Dismiss
        </button>
      )}
    </div>
  );
}
