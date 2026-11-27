import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-tight transition-colors",
  {
    variants: {
      variant: {
        plum: "bg-[var(--cb-accent-bg)] text-[var(--cb-accent-fg)] border border-[var(--cb-accent-strong)]",
        lavender: "bg-[var(--cb-accent-strong)] text-[var(--cb-accent-fg)]",
        sage: "bg-[var(--cb-sage-bg)] text-[var(--cb-sage-fg)] border border-[var(--cb-sage-dot)]/30",
        terracotta:
          "bg-[var(--cb-terra-bg)] text-[var(--cb-terra-fg)] border border-[var(--cb-terra-solid)]/35",
        neutral:
          "bg-[var(--cb-surface-subtle)] text-[var(--cb-text-muted)] border border-[var(--cb-border)]",
        danger:
          "bg-[var(--cb-danger-bg)] text-[var(--cb-danger-fg)] border border-[var(--cb-danger-solid)]/45",
        teal: "bg-[var(--cb-sage-bg)] text-[var(--cb-sage-fg)] border border-[var(--cb-sage-dot)]/30",
        navy: "bg-[var(--cb-primary)] text-[var(--cb-primary-fg)]",
        amber:
          "bg-[var(--cb-terra-bg)] text-[var(--cb-terra-fg)] border border-[var(--cb-terra-solid)]/35",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
