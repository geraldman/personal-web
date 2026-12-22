"use client";

import { useEffect, useRef, useState } from "react";
import { FiCheck, FiChevronDown, FiLayers } from "react-icons/fi";
import { BUILTIN_TECH_SYMBOLS, techIcons } from "@/lib/techIcons";
import { cn } from "@/lib/utils";
import type { SkillIconKind } from "@/types";

export interface StackFilterOption {
  key: string;
  label: string;
  count: number;
  icon_kind?: SkillIconKind;
  icon_ref?: string;
  color?: string;
}

interface StackFilterDropdownProps {
  options: StackFilterOption[];
  value: string;
  onChange: (nextKey: string) => void;
  totalProjectsCount: number;
}

function StackOptionLogo({ option }: { option: StackFilterOption }) {
  if (option.icon_kind === "uploaded" && option.icon_ref) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- supports uploaded SVG and WebP brand logos */
      <img
        src={option.icon_ref}
        alt=""
        width={16}
        height={16}
        className="h-4 w-4 shrink-0 object-contain"
      />
    );
  }

  if (option.icon_kind === "badge" && option.icon_ref) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded border border-[var(--color-border)] px-1 font-mono text-[9px] leading-none text-[var(--color-text-secondary)]"
      >
        {option.icon_ref}
      </span>
    );
  }

  const SymbolIcon =
    (option.icon_ref ? BUILTIN_TECH_SYMBOLS[option.icon_ref] : undefined) ??
    techIcons[option.key]?.icon;

  if (SymbolIcon) {
    return (
      <SymbolIcon
        className="h-4 w-4 shrink-0"
        style={{ color: option.color ?? techIcons[option.key]?.color }}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded border border-[var(--color-border)] px-1 font-mono text-[9px] leading-none text-[var(--color-text-secondary)]"
    >
      {option.label.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function StackFilterDropdown({
  options,
  value,
  onChange,
  totalProjectsCount,
}: StackFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedOption = options.find((opt) => opt.key === value) ?? null;
  const totalMenuItems = options.length + 1; // index 0 = "All technologies"

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && rootRef.current && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const openMenu = (initialIndex?: number) => {
    const selectedIdx = value
      ? options.findIndex((o) => o.key === value) + 1
      : 0;
    const nextIndex = initialIndex ?? Math.max(0, selectedIdx);
    setFocusedIndex(nextIndex);
    setOpen(true);
    window.requestAnimationFrame(() => {
      optionRefs.current[nextIndex]?.focus();
    });
  };

  const handleSelect = (nextKey: string) => {
    onChange(nextKey);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu(event.key === "ArrowUp" ? totalMenuItems - 1 : undefined);
      }
    }
  };

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = (index + 1) % totalMenuItems;
      setFocusedIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = (index - 1 + totalMenuItems) % totalMenuItems;
      setFocusedIndex(prev);
      optionRefs.current[prev]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusedIndex(0);
      optionRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const last = totalMenuItems - 1;
      setFocusedIndex(last);
      optionRefs.current[last]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <div className="flex items-center gap-2">
        <span
          id="projects-stack-filter-label"
          className="text-xs font-medium text-[var(--color-text-muted)]"
        >
          Stack
        </span>

        <button
          ref={triggerRef}
          id="projects-stack-filter"
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="projects-stack-filter-label projects-stack-filter"
          data-selected-tech={value}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            "inline-flex min-h-[44px] min-w-[196px] items-center justify-between gap-3 rounded-lg border px-3.5 text-sm transition-[border-color,background-color,color] duration-150",
            selectedOption || open
              ? "border-[var(--color-accent-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
              : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)]",
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {selectedOption ? (
              <>
                <StackOptionLogo option={selectedOption} />
                <span className="truncate font-medium">{selectedOption.label}</span>
                <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                  {selectedOption.count}
                </span>
              </>
            ) : (
              <>
                <FiLayers
                  size={15}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-text-muted)]"
                />
                <span className="truncate text-[var(--color-text-secondary)]">
                  All technologies
                </span>
              </>
            )}
          </span>

          <FiChevronDown
            size={16}
            aria-hidden="true"
            className={cn(
              "shrink-0 text-[var(--color-text-muted)] transition-transform duration-150",
              open && "rotate-180 text-[var(--color-accent)]",
            )}
          />
        </button>
      </div>

      {open ? (
        <div
          role="listbox"
          aria-label="Filter projects by technology"
          className="modal-panel-in overlay-scrollbar absolute right-0 top-[calc(100%+6px)] z-40 max-h-72 w-64 overflow-y-auto rounded-xl border border-[var(--color-border-hover)] bg-[var(--color-surface)] p-1.5 shadow-[0_16px_44px_rgba(0,0,0,0.65)]"
        >
          <button
            ref={(el) => {
              optionRefs.current[0] = el;
            }}
            type="button"
            role="option"
            aria-selected={!value}
            tabIndex={focusedIndex === 0 ? 0 : -1}
            onClick={() => handleSelect("")}
            onKeyDown={(e) => handleOptionKeyDown(e, 0)}
            className={cn(
              "flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors duration-150",
              !value
                ? "bg-[var(--color-accent-dim)] font-medium text-[var(--color-accent)]"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]",
            )}
          >
            <FiLayers
              size={15}
              aria-hidden="true"
              className="shrink-0 opacity-80"
            />
            <span className="min-w-0 flex-1 truncate">All technologies</span>
            <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
              {totalProjectsCount}
            </span>
            {!value ? (
              <FiCheck size={14} aria-hidden="true" className="shrink-0" />
            ) : null}
          </button>

          <div
            role="separator"
            className="my-1 border-t border-[var(--color-border)]"
          />

          {options.map((option, idx) => {
            const itemIndex = idx + 1;
            const isSelected = value === option.key;

            return (
              <button
                key={option.key}
                ref={(el) => {
                  optionRefs.current[itemIndex] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={focusedIndex === itemIndex ? 0 : -1}
                onClick={() => handleSelect(option.key)}
                onKeyDown={(e) => handleOptionKeyDown(e, itemIndex)}
                className={cn(
                  "flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors duration-150",
                  isSelected
                    ? "bg-[var(--color-accent-dim)] font-medium text-[var(--color-accent)]"
                    : "text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]",
                )}
              >
                <StackOptionLogo option={option} />
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                  {option.count}
                </span>
                {isSelected ? (
                  <FiCheck size={14} aria-hidden="true" className="shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
