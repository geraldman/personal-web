"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  size?: "sm" | "md";
  surface?: "bg" | "surface";
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

interface MenuCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

function computeMenuCoords(rect: DOMRect): MenuCoords {
  const padding = 8;
  const gap = 6;
  const preferredMax = 240;
  const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - padding - gap);
  const spaceAbove = Math.max(0, rect.top - padding - gap);
  const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;

  const width = Math.min(Math.max(rect.width, 160), window.innerWidth - padding * 2);
  const left = Math.min(Math.max(padding, rect.left), window.innerWidth - width - padding);

  if (openUpward) {
    return {
      left,
      width,
      bottom: window.innerHeight - rect.top + gap,
      maxHeight: Math.min(preferredMax, Math.max(120, spaceAbove)),
    };
  }

  return {
    left,
    width,
    top: rect.bottom + gap,
    maxHeight: Math.min(preferredMax, Math.max(120, spaceBelow)),
  };
}

export function Select({
  value,
  onChange,
  options,
  placeholder = "Select...",
  size = "md",
  surface = "bg",
  disabled = false,
  ariaLabel,
  className,
}: SelectProps) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const selectedOption = options.find((opt) => opt.value === value);

  const findNextEnabledIndex = useCallback(
    (startIndex: number, direction: 1 | -1): number => {
      if (options.length === 0) return -1;
      for (let step = 0; step < options.length; step++) {
        const idx = (startIndex + step * direction + options.length) % options.length;
        if (!options[idx]?.disabled) return idx;
      }
      return -1;
    },
    [options],
  );

  const openMenu = useCallback(
    (initialHighlight?: number) => {
      if (disabled || !triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords(computeMenuCoords(rect));

      const selectedIdx = options.findIndex((opt) => opt.value === value && !opt.disabled);
      const fallbackIdx = findNextEnabledIndex(0, 1);
      const targetIdx =
        initialHighlight !== undefined && !options[initialHighlight]?.disabled
          ? initialHighlight
          : selectedIdx >= 0
            ? selectedIdx
            : fallbackIdx;

      setHighlightedIndex(targetIdx);
      setOpen(true);
    },
    [disabled, findNextEnabledIndex, options, value],
  );

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    setHighlightedIndex(-1);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const commitOption = useCallback(
    (option: SelectOption) => {
      if (option.disabled) return;
      onChange(option.value);
      closeMenu(true);
    },
    [closeMenu, onChange],
  );

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      closeMenu(false);
    }

    function updatePosition(event: Event) {
      if (
        event.type === "scroll" &&
        event.target instanceof Node &&
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      if (!triggerRef.current) return;
      setCoords(computeMenuCoords(triggerRef.current.getBoundingClientRect()));
    }

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [closeMenu, open]);

  useEffect(() => {
    if (!open || highlightedIndex < 0 || !menuRef.current) return;
    const optionEl = menuRef.current.querySelector<HTMLElement>(
      `[data-option-index="${highlightedIndex}"]`,
    );
    optionEl?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        if (!open) {
          openMenu();
          return;
        }
        const next = findNextEnabledIndex(highlightedIndex + 1, 1);
        if (next >= 0) setHighlightedIndex(next);
        return;
      }
      case "ArrowUp": {
        event.preventDefault();
        if (!open) {
          openMenu();
          return;
        }
        const prev = findNextEnabledIndex(
          highlightedIndex <= 0 ? options.length - 1 : highlightedIndex - 1,
          -1,
        );
        if (prev >= 0) setHighlightedIndex(prev);
        return;
      }
      case "Home": {
        if (!open) return;
        event.preventDefault();
        const first = findNextEnabledIndex(0, 1);
        if (first >= 0) setHighlightedIndex(first);
        return;
      }
      case "End": {
        if (!open) return;
        event.preventDefault();
        const last = findNextEnabledIndex(options.length - 1, -1);
        if (last >= 0) setHighlightedIndex(last);
        return;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        if (!open) {
          openMenu();
          return;
        }
        const current = options[highlightedIndex];
        if (current && !current.disabled) {
          commitOption(current);
        } else {
          closeMenu(true);
        }
        return;
      }
      case "Escape": {
        if (!open) return;
        event.preventDefault();
        closeMenu(true);
        return;
      }
      case "Tab": {
        if (open) closeMenu(false);
        return;
      }
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-md border text-left outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          size === "sm" ? "min-h-[38px] px-3 text-xs" : "min-h-[42px] px-3 text-sm",
          surface === "bg" ? "bg-[var(--color-bg)]" : "bg-[var(--color-surface)]",
          open
            ? "border-[var(--color-border-hover)]"
            : "border-[var(--color-border)] hover:border-[var(--color-border-hover)] focus:border-[var(--color-border-hover)]",
          className,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedOption?.icon && (
            <span className="flex shrink-0 items-center">{selectedOption.icon}</span>
          )}
          <span
            className={cn(
              "truncate",
              selectedOption
                ? "text-[var(--color-text-primary)]"
                : "text-[var(--color-text-muted)]",
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={cn(
            "h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-150",
            open && "rotate-180 text-[var(--color-text-secondary)]",
          )}
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
              maxHeight: coords.maxHeight,
            }}
            className="overlay-scrollbar z-[60] overflow-y-auto rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] p-1 shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-[var(--color-text-muted)]">
                No options
              </div>
            ) : (
              options.map((option, idx) => {
                const isSelected = option.value === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    data-option-index={idx}
                    onMouseEnter={() => {
                      if (!option.disabled) setHighlightedIndex(idx);
                    }}
                    onClick={() => commitOption(option)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                      size === "sm" ? "text-xs" : "text-sm",
                      isHighlighted || isSelected
                        ? "bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      {option.icon && (
                        <span className="flex shrink-0 items-center">{option.icon}</span>
                      )}
                      <span className="truncate">{option.label}</span>
                    </span>

                    {isSelected && (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                      >
                        <path
                          d="M3.5 8.5l3 3 6-6.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
