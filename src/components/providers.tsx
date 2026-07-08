"use client";

import { ThemeProvider, useTheme } from "next-themes";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Toaster } from "sonner";

type AccentCtx = { accent: string; setAccent: (a: string) => void };
const AccentContext = createContext<AccentCtx>({
  accent: "green",
  setAccent: () => {},
});

export function useAccent() {
  return useContext(AccentContext);
}

function AccentProvider({ children }: { children: React.ReactNode }) {
  const [accent, setAccentState] = useState("green");

  useEffect(() => {
    const stored =
      typeof document !== "undefined"
        ? document.documentElement.dataset.accent
        : null;
    if (stored) setAccentState(stored);
  }, []);

  const setAccent = useCallback((a: string) => {
    setAccentState(a);
    document.documentElement.dataset.accent = a;
    try {
      localStorage.setItem("accent", a);
    } catch {}
  }, []);

  return (
    <AccentContext.Provider value={{ accent, setAccent }}>
      {children}
    </AccentContext.Provider>
  );
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={(resolvedTheme as "light" | "dark") ?? "dark"}
      position="bottom-right"
      toastOptions={{
        style: {
          background: "var(--popover)",
          color: "var(--popover-foreground)",
          border: "1px solid var(--border)",
        },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <AccentProvider>
        {children}
        <ThemedToaster />
      </AccentProvider>
    </ThemeProvider>
  );
}
