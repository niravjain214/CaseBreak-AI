import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cb-primary)]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cb-bg)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--cb-primary)] text-[var(--cb-primary-fg)] hover:bg-[var(--cb-primary-hover)] shadow-sm",
        plum: "bg-[var(--cb-primary)] text-[var(--cb-primary-fg)] hover:bg-[var(--cb-primary-hover)] shadow-sm",
        soft: "bg-[var(--cb-accent-bg)] text-[var(--cb-accent-fg)] hover:bg-[var(--cb-accent-strong)]",
        outline:
          "border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] hover:bg-[var(--cb-surface-subtle)] hover:border-[var(--cb-border-strong)]",
        ghost: "text-[var(--cb-text)] hover:bg-[var(--cb-accent-bg)] hover:text-[var(--cb-accent-fg)]",
        sage: "bg-[var(--cb-sage-bg)] text-[var(--cb-sage-fg)] border border-[var(--cb-sage-dot)]/35 hover:opacity-90",
        terracotta:
          "bg-[var(--cb-terra-solid)] text-[#FFFEFC] hover:bg-[var(--cb-terra-hover)]",
        destructive:
          "bg-[var(--cb-danger-solid)] text-[#FFFEFC] hover:bg-[var(--cb-danger-hover)]",
        navy: "bg-[var(--cb-primary)] text-[var(--cb-primary-fg)] hover:bg-[var(--cb-primary-hover)] shadow-sm",
        amber:
          "bg-[var(--cb-terra-solid)] text-[#FFFEFC] hover:bg-[var(--cb-terra-hover)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3.5 text-xs",
        lg: "h-11 rounded-xl px-5 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />
  )
);
Button.displayName = "Button";
