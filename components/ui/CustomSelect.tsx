"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
}

export function CustomSelect({
  value,
  options,
  onChange,
  placeholder = "Choose an option",
  ariaLabel,
  id,
  disabled = false,
  variant = "field",
  className,
}: {
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  variant?: "field" | "pill" | "compact";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, options.findIndex(o => o.value === value)),
  );
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const idx = options.findIndex(o => o.value === value);
    if (idx >= 0) setActiveIndex(idx);
  }, [value, options]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onDocKeyDown(event: KeyboardEvent | globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onDocKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onDocKeyDown);
    };
  }, [open]);

  function toggleOpen() {
    if (disabled) return;
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setFlipUp(window.innerHeight - rect.bottom < 220 && rect.top > 220);
    }
    setOpen(prev => !prev);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        toggleOpen();
        return;
      }
      setActiveIndex(prev =>
        event.key === "ArrowDown"
          ? Math.min(options.length - 1, prev + 1)
          : Math.max(0, prev - 1),
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open && options[activeIndex]) {
        onChange(options[activeIndex].value);
        setOpen(false);
      } else {
        toggleOpen();
      }
    } else if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    }
  }

  const triggerSizeClass =
    variant === "pill"
      ? "h-10 rounded-full px-3.5 text-[13.5px] font-semibold bg-[var(--surface,#f4f6fb)]"
      : variant === "compact"
        ? "h-9 rounded-[10px] px-2.5 text-xs font-semibold bg-[var(--paper,#ffffff)]"
        : "h-11 rounded-[10px] px-3 text-sm font-medium bg-[var(--paper,#ffffff)]";

  return (
    <div ref={wrapRef} className={cn("relative min-w-0", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={toggleOpen}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-2 border border-[var(--line,#e6e8eb)] text-left text-[var(--ink,#0a2540)] transition-colors",
          "hover:border-[var(--accent,#4932bb)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent,#4932bb)]",
          "disabled:cursor-not-allowed disabled:opacity-55",
          open && "border-[var(--accent,#4932bb)]",
          triggerSizeClass,
        )}
      >
        <span className={cn("truncate", !selected && "text-[var(--muted,#627d98)]")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={variant === "compact" ? 14 : 16}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-[var(--muted,#627d98)] transition-transform duration-150",
            open && "rotate-180 text-[var(--accent,#4932bb)]",
          )}
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ?? placeholder}
          className={cn(
            "absolute left-0 z-50 min-w-full w-max max-w-[min(90vw,320px)] max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-[var(--line,#e6e8eb)] bg-[var(--paper,#ffffff)] p-1.5 text-[var(--ink,#0a2540)] shadow-xl",
            flipUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]",
          )}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isActive = idx === activeIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                  isSelected
                    ? "bg-[var(--accent-soft,#eeebff)] text-[var(--accent,#4932bb)] font-semibold"
                    : isActive
                      ? "bg-[var(--surface,#f4f6fb)] text-[var(--ink,#0a2540)]"
                      : "hover:bg-[var(--surface,#f4f6fb)]",
                )}
              >
                <div className="min-w-0">
                  <div className="truncate leading-snug">{option.label}</div>
                  {option.description && (
                    <div className="mt-0.5 text-[11px] leading-snug text-[var(--muted,#627d98)]">
                      {option.description}
                    </div>
                  )}
                </div>
                {isSelected && <Check size={15} aria-hidden="true" className="mt-0.5 shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
