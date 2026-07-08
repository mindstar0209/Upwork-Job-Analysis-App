"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function ChartCard({
  title,
  description,
  icon,
  action,
  className,
  bodyClassName,
  delay = 0,
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "card-surface flex flex-col hover:shadow-elevated",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 p-5 pb-2">
        <div className="flex items-start gap-2.5">
          {icon && (
            <span className="mt-0.5 grid size-8 place-items-center rounded-lg bg-primary-soft text-primary [&_svg]:size-4">
              {icon}
            </span>
          )}
          <div>
            <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className={cn("flex-1 p-5 pt-1", bodyClassName)}>{children}</div>
    </motion.section>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; payload?: Record<string, unknown> }>;
  label?: string | number;
  valueFormatter?: (v: number, name?: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass min-w-[9rem] rounded-lg border border-border p-2.5 shadow-elevated">
      {label != null && (
        <p className="mb-1.5 text-xs font-medium text-foreground">{label}</p>
      )}
      <div className="flex flex-col gap-1">
        {payload.map((item, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ background: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold tabular-nums">
              {valueFormatter
                ? valueFormatter(item.value ?? 0, item.name)
                : item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
