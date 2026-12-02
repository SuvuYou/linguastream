export type PageSlot = number | "gap";

export function pageSlots(current: number, count: number): PageSlot[] {
  if (count <= 7) return Array.from({ length: count }, (_, k) => k);
  const shown = new Set([0, count - 1, current - 1, current, current + 1].filter((p) => p >= 0 && p < count));
  if (current <= 2) [1, 2, 3].forEach((p) => shown.add(p));
  if (current >= count - 3) [count - 4, count - 3, count - 2].forEach((p) => shown.add(p));
  const pages = [...shown].sort((a, b) => a - b);
  const slots: PageSlot[] = [];
  pages.forEach((p, k) => {
    if (k > 0 && p - pages[k - 1]! > 1) slots.push("gap");
    slots.push(p);
  });
  return slots;
}
