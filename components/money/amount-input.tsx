"use client";

import { useState, type ComponentProps } from "react";

import { TextField } from "@/components/forms/fields";
import { MAX_AMOUNT } from "@/lib/money";

const grouped = new Intl.NumberFormat("id-ID");

type AmountFieldProps = Omit<ComponentProps<typeof TextField>, "value" | "onChange" | "type"> & {
  value: number | null;
  onChange: (value: number | null) => void;
  allowNegative?: boolean;
};

/** Input nominal Rupiah: titik ribuan muncul saat diketik, nilai keluarnya number (null = kosong). */
export function AmountField({ value, onChange, allowNegative, ...props }: AmountFieldProps) {
  // Tanda minus yang belum diikuti angka belum punya nilai, jadi disimpan terpisah.
  const [minusOnly, setMinusOnly] = useState(false);
  // Nol ditampilkan sebagai kolom kosong (placeholder "0"), agar ketikan tidak menempel pada angka 0.
  const text = value ? grouped.format(value) : minusOnly ? "-" : "";

  return (
    <TextField
      {...props}
      type="text"
      inputMode={allowNegative ? "text" : "numeric"}
      autoComplete="off"
      placeholder="0"
      className="tabular-nums"
      value={text}
      onChange={(e) => {
        const raw = e.target.value;
        const negative = Boolean(allowNegative) && raw.includes("-");
        const digits = raw.replace(/\D/g, "");
        setMinusOnly(negative && !digits);
        if (!digits) return onChange(null);
        const next = Math.min(Number(digits), MAX_AMOUNT);
        onChange(negative && next !== 0 ? -next : next);
      }}
    />
  );
}
