import type { ReactNode } from "react";

export const settingsCard =
  "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

export function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`${settingsCard} flex flex-col gap-gutter-md p-gutter-lg`}
    >
      <div>
        <h2 className="font-headline text-title-lg text-light-on-surface">
          {title}
        </h2>
        {description && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
