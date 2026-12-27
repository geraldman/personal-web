"use client";

import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";

type SpinnerSize = "xs" | "sm" | "md";

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-5 w-5",
};

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
}

export function Spinner({ size = "sm", className }: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn(
        "shrink-0 animate-spin motion-reduce:animate-none",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.2"
      />
      <path
        d="M8 2a6 6 0 0 1 6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface NavLinkSpinnerProps {
  size?: "xs" | "sm";
  className?: string;
}

export function NavLinkSpinner({ size = "xs", className }: NavLinkSpinnerProps) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Spinner size={size} className={className} />;
}
