"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const inputClass =
  "h-12 w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md font-body text-body-md text-light-on-surface placeholder:text-light-outline transition-colors duration-state-change focus:outline-none focus:ring-2 focus:ring-brand-teal aria-invalid:border-expense aria-invalid:ring-expense/30 disabled:opacity-60";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: ReactNode;
};

export function TextField({ label, error, hint, className, ...props }: TextFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface-variant">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(inputClass, className)}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

export function PasswordField({ label, error, hint, className, ...props }: TextFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface-variant">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, "pr-12", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-md text-light-on-surface-variant hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
        >
          <Icon name={visible ? "visibility_off" : "visibility"} className="text-[20px]" />
        </button>
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <p id={`${id}-error`} role="alert" className="font-body text-body-sm text-expense">
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="font-body text-body-sm text-light-on-surface-variant">
        {hint}
      </p>
    );
  }
  return null;
}

export function SubmitButton({
  pending,
  children,
  pendingText = "Memproses…",
  className,
}: {
  pending: boolean;
  children: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      data-slot="form-actions"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "inline-flex h-12 w-full items-center justify-center gap-gutter-sm rounded-md bg-light-primary px-gutter-xl font-label text-label-lg text-light-on-primary shadow-sm transition-opacity duration-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 disabled:opacity-60",
        className,
      )}
    >
      {pending && <Icon name="progress_activity" className="animate-spin text-[20px]" />}
      {pending ? pendingText : children}
    </button>
  );
}

export function FormAlert({ message, tone = "error" }: { message: string | null; tone?: "error" | "success" }) {
  if (!message) return null;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-gutter-sm rounded-md px-gutter-md py-gutter-sm font-body text-body-sm",
        tone === "error" ? "bg-expense-container text-expense" : "bg-income-container text-income",
      )}
    >
      <Icon name={tone === "error" ? "error" : "check_circle"} className="text-[20px]" />
      <span>{message}</span>
    </div>
  );
}
