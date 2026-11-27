import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        teal: "bg-[#DCEFEB] text-[#147D76]",
        navy: "bg-[#0B1F33] text-white",
        amber: "bg-[#D49A32]/15 text-[#9a6c18] border border-[#D49A32]/30",
        neutral: "bg-slate-100 text-slate-700",
        danger: "bg-red-50 text-red-700 border border-red-200",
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
