const TONES: Record<string, string> = {
  food: "bg-cat-food-bg text-cat-food-fg",
  transport: "bg-cat-transport-bg text-cat-transport-fg",
  bills: "bg-cat-bills-bg text-cat-bills-fg",
  edu: "bg-cat-edu-bg text-cat-edu-fg",
  health: "bg-cat-health-bg text-cat-health-fg",
  shopping: "bg-cat-shopping-bg text-cat-shopping-fg",
};

/** Kelas warna ikon kategori; kategori tanpa warna memakai netral. */
export function categoryTone(color: string | null | undefined) {
  return (color && TONES[color]) || "bg-light-surface-container text-light-on-surface-variant";
}

/**
 * Urutkan kategori dari yang paling sering dipakai; yang sama banyaknya tetap pada urutan semula.
 */
export function sortByUsage<T extends { id: string }>(categories: T[], usedIds: (string | null)[]) {
  const count = new Map<string, number>();
  for (const id of usedIds) if (id) count.set(id, (count.get(id) ?? 0) + 1);
  return [...categories].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0));
}
