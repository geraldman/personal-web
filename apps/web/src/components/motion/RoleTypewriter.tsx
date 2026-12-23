"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const DEFAULT_ROLES = ["Software Engineer", "Security Engineer"] as const;
const DEFAULT_SR_TEXT = "Software & Security Engineer";

const TYPE_MS = 62;
const DELETE_MS = 36;
const INITIAL_HOLD_MS = 1800;
const HOLD_MS = 2400;
const PAUSE_MS = 320;

type Phase = "initial-hold" | "holding" | "deleting" | "typing";

interface RoleTypewriterProps {
  roles?: readonly string[];
  srText?: string;
  className?: string;
}

export function RoleTypewriter({
  roles = DEFAULT_ROLES,
  srText = DEFAULT_SR_TEXT,
  className,
}: RoleTypewriterProps) {
  const prefersReducedMotion = useReducedMotion();
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayText, setDisplayText] = useState<string>(
    roles[0] ?? DEFAULT_ROLES[0],
  );
  const [phase, setPhase] = useState<Phase>("initial-hold");

  useEffect(() => {
    if (prefersReducedMotion || roles.length <= 1) return;

    const activeRole = roles[roleIndex % roles.length] ?? DEFAULT_ROLES[0];
    let timer: number;

    if (phase === "initial-hold") {
      timer = window.setTimeout(() => {
        setPhase("deleting");
      }, INITIAL_HOLD_MS);
    } else if (phase === "holding") {
      timer = window.setTimeout(() => {
        setPhase("deleting");
      }, HOLD_MS);
    } else if (phase === "deleting") {
      if (displayText.length > 0) {
        timer = window.setTimeout(() => {
          setDisplayText(displayText.slice(0, -1));
        }, DELETE_MS);
      } else {
        timer = window.setTimeout(() => {
          setRoleIndex((prev) => (prev + 1) % roles.length);
          setPhase("typing");
        }, PAUSE_MS);
      }
    } else if (displayText.length < activeRole.length) {
      timer = window.setTimeout(() => {
        setDisplayText(activeRole.slice(0, displayText.length + 1));
      }, TYPE_MS);
    } else {
      timer = window.setTimeout(() => {
        setPhase("holding");
      }, 0);
    }

    return () => window.clearTimeout(timer);
  }, [displayText, phase, prefersReducedMotion, roleIndex, roles]);

  const visibleText = prefersReducedMotion ? srText : displayText;

  return (
    <span className={cn("inline-grid max-w-full align-baseline", className)}>
      <span className="sr-only">{srText}</span>
      {!prefersReducedMotion &&
        roles.map((role) => (
          <span
            key={role}
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 select-none whitespace-nowrap pr-[0.14em]"
          >
            {role}
          </span>
        ))}
      <span
        aria-hidden="true"
        data-role-typewriter=""
        className={cn(
          "col-start-1 row-start-1 inline-flex items-baseline",
          !prefersReducedMotion && "whitespace-nowrap",
        )}
      >
        <span>{visibleText}</span>
        {!prefersReducedMotion && (
          <span
            aria-hidden="true"
            className="caret-blink ml-[0.06em] inline-block h-[0.82em] w-[1.5px] shrink-0 translate-y-[0.04em] bg-[var(--color-accent)]"
          />
        )}
      </span>
    </span>
  );
}
