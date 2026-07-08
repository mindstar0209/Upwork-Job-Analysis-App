"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Tabs({
  tabs,
  children,
}: {
  tabs: { id: string; label: string; icon?: React.ReactNode }[];
  children: (active: string) => React.ReactNode;
}) {
  const [active, setActive] = useState(tabs[0]?.id);

  return (
    <div>
      <div className="mb-6 inline-flex rounded-xl border border-border bg-card p-1 shadow-soft">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActive(t.id)}
            className={cn(
              "relative flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors [&_svg]:size-4",
              active === t.id
                ? "text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active === t.id && (
              <motion.span
                layoutId="tab-active"
                className="absolute inset-0 rounded-lg bg-primary shadow-soft"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {t.icon}
              {t.label}
            </span>
          </button>
        ))}
      </div>
      <motion.div
        key={active}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {children(active)}
      </motion.div>
    </div>
  );
}
