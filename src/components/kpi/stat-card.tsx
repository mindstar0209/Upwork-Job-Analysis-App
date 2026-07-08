"use client";

import { useEffect, useState } from "react";
import { animate, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatById, type FormatId } from "@/lib/format";

export type Stat = {
  label: string;
  value: number;
  format?: FormatId;
  icon?: React.ReactNode;
  hint?: string;
  delta?: number; // percent, optional
  accent?: string; // css var color
};

function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format?: FormatId;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [value]);

  return (
    <span className="tabular-nums">
      {format ? formatById(display, format) : Math.round(display).toLocaleString()}
    </span>
  );
}

export function StatCard({ stat, index = 0 }: { stat: Stat; index?: number }) {
  const positive = (stat.delta ?? 0) >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="card-surface group relative overflow-hidden p-5 hover:shadow-elevated"
    >
      <div
        className="absolute -right-8 -top-8 size-24 rounded-full opacity-[0.07] blur-xl transition-opacity duration-300 group-hover:opacity-[0.14]"
        style={{ background: stat.accent ?? "var(--primary)" }}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          {stat.label}
        </span>
        {stat.icon && (
          <span
            className="grid size-8 place-items-center rounded-lg [&_svg]:size-4"
            style={{
              background:
                "color-mix(in srgb, " +
                (stat.accent ?? "var(--primary)") +
                " 14%, transparent)",
              color: stat.accent ?? "var(--primary)",
            }}
          >
            {stat.icon}
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
        <AnimatedNumber value={stat.value} format={stat.format} />
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        {stat.delta != null && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-xs font-medium",
              positive ? "text-success" : "text-destructive",
            )}
          >
            {positive ? (
              <ArrowUpRight className="size-3.5" />
            ) : (
              <ArrowDownRight className="size-3.5" />
            )}
            {Math.abs(stat.delta)}%
          </span>
        )}
        {stat.hint && (
          <span className="text-xs text-muted-foreground">{stat.hint}</span>
        )}
      </div>
    </motion.div>
  );
}
