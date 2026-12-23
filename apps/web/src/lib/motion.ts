export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export const APPLE_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.8,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: "some",
} as const;

export const DURATION = {
  fast: 0.22,
  base: 0.45,
  slow: 0.68,
} as const;
