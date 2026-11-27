import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3.5 py-2 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)]/75 transition-colors focus-visible:outline-none focus-visible:border-[var(--cb-primary)] focus-visible:ring-2 focus-visible:ring-[var(--cb-primary)]/20 disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[88px] w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3.5 py-2.5 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)]/75 transition-colors focus-visible:outline-none focus-visible:border-[var(--cb-primary)] focus-visible:ring-2 focus-visible:ring-[var(--cb-primary)]/20 disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-sm text-[var(--cb-text)] transition-colors focus-visible:outline-none focus-visible:border-[var(--cb-primary)] focus-visible:ring-2 focus-visible:ring-[var(--cb-primary)]/20 disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";
