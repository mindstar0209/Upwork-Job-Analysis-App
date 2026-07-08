"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Briefcase,
  BarChart3,
  Settings,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { AccentPicker } from "./accent-picker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard", subtitle: "Your Upwork market at a glance" },
  "/jobs": { title: "Jobs", subtitle: "Browse and manage saved postings" },
  "/analytics": {
    title: "Analytics",
    subtitle: "Deep-dive into rates, skills & clients",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Connect Upwork, import data & personalize",
  },
};

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Topbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const meta =
    TITLES[pathname] ??
    (pathname.startsWith("/jobs")
      ? { title: "Job detail", subtitle: "Full posting & client profile" }
      : { title: "Upwork Lens", subtitle: "" });

  return (
    <header className="glass sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border px-4 sm:px-6">
      <Button
        variant="outline"
        size="icon"
        className="lg:hidden"
        aria-label="Menu"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-4" />
      </Button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
          {meta.title}
        </h1>
        {meta.subtitle && (
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            {meta.subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <AccentPicker />
        <ThemeToggle />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-sidebar p-4 lg:hidden"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <Sparkles className="size-5" />
                  </div>
                  <span className="font-semibold">
                    Upwork<span className="text-primary">Lens</span>
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                >
                  <X className="size-4" />
                </Button>
              </div>
              <nav className="mt-6 flex flex-col gap-1">
                {NAV.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-primary-soft text-primary"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <Icon className="size-4.5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
