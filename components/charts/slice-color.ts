/** Warna irisan donut; dipakai juga oleh legenda di Server Component (bukan modul 'use client'). */
export const sliceColor = (color: string | null) =>
  color ? `var(--color-cat-${color}-fg)` : "var(--color-light-outline)";
