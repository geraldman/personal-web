export function planItemReorder<T extends { id: string; sort_order: number }>(
  items: readonly T[],
  targetId: string,
  direction: "up" | "down",
): Array<{ id: string; sort_order: number }> | null {
  const idx = items.findIndex((item) => item.id === targetId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= items.length) {
    return null;
  }

  const reordered = items.slice();
  const temp = reordered[idx];
  reordered[idx] = reordered[swapIdx];
  reordered[swapIdx] = temp;

  const updates: Array<{ id: string; sort_order: number }> = [];
  for (let i = 0; i < reordered.length; i++) {
    const item = reordered[i];
    const nextSortOrder = i + 1;
    if (item.sort_order !== nextSortOrder) {
      updates.push({ id: item.id, sort_order: nextSortOrder });
    }
  }

  return updates;
}
