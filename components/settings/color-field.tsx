import type { UseFormRegisterReturn } from "react-hook-form";

import { avatarColorClass } from "@/components/layout/member-avatars";
import { Icon } from "@/components/ui/icon";
import { COLOR_LABELS } from "@/lib/category-options";

const LABELS: Record<string, string> = {
  teal: "Teal",
  ...COLOR_LABELS,
  "": "Netral",
};

/** Pilihan warna berbentuk lingkaran (radio). */
export function ColorField({
  legend,
  values,
  register,
}: {
  legend: string;
  values: readonly string[];
  register: UseFormRegisterReturn;
}) {
  return (
    <fieldset>
      <legend className="mb-gutter-xs font-label text-label-md text-light-on-surface-variant">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-gutter-xs">
        {values.map((value) => (
          <label
            key={value}
            title={LABELS[value]}
            className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-transparent has-checked:border-brand-teal has-focus-visible:ring-2 has-focus-visible:ring-brand-teal"
          >
            <input
              type="radio"
              value={value}
              className="sr-only"
              aria-label={LABELS[value]}
              {...register}
            />
            <span
              className={`flex size-8 items-center justify-center rounded-full ${
                value
                  ? avatarColorClass(value)
                  : "bg-light-surface-container text-light-on-surface-variant"
              }`}
            >
              <Icon
                name="check"
                className="invisible text-title-sm group-has-checked:visible"
              />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
