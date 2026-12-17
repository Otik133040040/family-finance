import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type IconProps = Omit<ComponentProps<"span">, "children"> & {
  /** Nama Material Symbol, mis. "restaurant", "payments". */
  name: string;
  /** Varian terisi (sumbu FILL = 1), dipakai untuk tab aktif. */
  filled?: boolean;
  /** Teks untuk pembaca layar. Tanpa label, ikon dianggap dekoratif (aria-hidden). */
  label?: string;
};

/** Ikon Material Symbols Outlined. "savings" (celengan) dari data lama ditampilkan sebagai bendera target. Ukuran mengikuti font-size, mis. className="text-headline-md". */
export function Icon({ name, filled = false, label, className, ...props }: IconProps) {
  return (
    <span
      className={cn("material-symbols-outlined select-none", className)}
      data-filled={filled || undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      {...props}
    >
      {name === "savings" ? "flag" : name}
    </span>
  );
}
