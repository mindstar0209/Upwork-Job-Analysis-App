"use client";

import { useEffect, useRef, useState } from "react";
import { Palette, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAccent } from "@/components/providers";
import { ACCENTS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function AccentPicker() {
  const { accent, setAccent } = useAccent();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="outline"
        size="icon"
        aria-label="Change accent color"
        onClick={() => setOpen((o) => !o)}
      >
        <Palette className="size-4" />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="glass absolute right-0 z-50 mt-2 w-52 rounded-xl border border-border p-3 shadow-elevated"
          >
            <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">
              Accent color
            </p>
            <div className="grid grid-cols-3 gap-2">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAccent(a.id)}
                  className={cn(
                    "group flex flex-col items-center gap-1.5 rounded-lg border p-2 transition-all hover:bg-muted",
                    accent === a.id
                      ? "border-primary/50 bg-primary-soft"
                      : "border-transparent",
                  )}
                >
                  <span
                    className="grid size-7 place-items-center rounded-full shadow-soft"
                    style={{ background: a.color }}
                  >
                    {accent === a.id && (
                      <Check className="size-3.5 text-white" />
                    )}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {a.label}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
