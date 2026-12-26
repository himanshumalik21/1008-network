"use client";

import React from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme, type ThemePreference } from "./ThemeProvider";

const OPTIONS: { id: ThemePreference; label: string; Icon: typeof Laptop }[] = [
  { id: "system", label: "Follow system theme", Icon: Laptop },
  { id: "light", label: "Light mode", Icon: Sun },
  { id: "dark", label: "Dark mode", Icon: Moon },
];

export function ThemeToggle({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  const { theme, mounted, setTheme } = useTheme();
  const activeTheme: ThemePreference = mounted ? theme : "system";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-100/90 p-1 backdrop-blur-md transition-colors dark:border-white/15 dark:bg-white/[0.06]",
        className
      )}
    >
      {OPTIONS.map(({ id, label, Icon }) => {
        const active = activeTheme === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => setTheme(id)}
            className={cn(
              "inline-flex items-center justify-center rounded-full transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#635BFF]",
              size === "sm" ? "h-8 w-8" : "h-9 w-9",
              active
                ? "bg-white text-slate-950 shadow-sm dark:bg-white/15 dark:text-white dark:shadow-none"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            <Icon
              className={size === "sm" ? "h-4 w-4" : "h-[17px] w-[17px]"}
              strokeWidth={active ? 2.1 : 1.75}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
