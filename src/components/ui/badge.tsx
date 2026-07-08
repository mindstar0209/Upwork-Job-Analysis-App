import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      tone: {
        muted:
          "border-transparent bg-muted text-muted-foreground",
        primary:
          "border-primary/20 bg-primary-soft text-primary",
        green:
          "border-transparent bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-success",
        blue: "border-transparent bg-[color-mix(in_srgb,var(--chart-2)_16%,transparent)] text-chart-2",
        amber:
          "border-transparent bg-[color-mix(in_srgb,var(--warning)_18%,transparent)] text-warning",
        red: "border-transparent bg-[color-mix(in_srgb,var(--destructive)_16%,transparent)] text-destructive",
        outline: "border-border bg-transparent text-foreground/70",
      },
    },
    defaultVariants: { tone: "muted" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props} />
  );
}
