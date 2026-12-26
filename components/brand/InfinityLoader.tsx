import React, { useId } from "react";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "w-[18px] h-[12px]",
  sm: "w-[26px] h-[17px]",
  md: "w-[36px] h-[24px]",
  lg: "w-[52px] h-[34px]",
} as const;

export function InfinityLoader({
  size = "sm",
  label = "Loading",
  showLabel = false,
  className,
}: {
  size?: keyof typeof SIZE_CLASSES;
  label?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <span
      role="status"
      aria-label={label}
      className={cn("inline-flex items-center gap-2 align-middle", className)}
    >
      <svg
        viewBox="0 0 100 66"
        aria-hidden="true"
        className={cn("shrink-0 overflow-visible select-none", SIZE_CLASSES[size])}
      >
        <defs>
          <linearGradient id={`loaderGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#635BFF" />
            <stop offset="50%" stopColor="#4E7BFF" />
            <stop offset="100%" stopColor="#00D4B2" />
          </linearGradient>
        </defs>

        <rect
          className="loader-zero-left"
          x="8"
          y="8"
          width="36"
          height="50"
          rx="16"
          ry="16"
          fill="none"
          strokeWidth="11"
        />

        <rect
          className="loader-zero-right"
          x="56"
          y="8"
          width="36"
          height="50"
          rx="16"
          ry="16"
          fill="none"
          strokeWidth="11"
        />

        <path
          className="loader-infinity-bloom"
          d="M 50 33 C 60 18 73 15 82 18 C 91 21 93 28 93 33 C 93 38 91 45 82 48 C 73 51 60 48 50 33 C 40 18 27 15 18 18 C 9 21 7 28 7 33 C 7 38 9 45 18 48 C 27 51 40 48 50 33 Z"
          fill="none"
          stroke={`url(#loaderGrad-${uid})`}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showLabel ? (
        <span>{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
