import { Icon } from "@/components/ui/icon";
import { PageHeader } from "./page-header";

/** Halaman fitur yang belum dibuat (PRD §8). */
export function ComingSoon({ title, icon, description }: { title: string; icon: string; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-gutter-xl py-section text-center shadow-card">
        <span className="flex size-20 items-center justify-center rounded-full bg-brand-teal-soft text-brand-teal">
          <Icon name={icon} className="text-display-lg" />
        </span>
        <h2 className="font-headline text-headline-md text-light-on-surface">Segera hadir</h2>
        <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">{description}</p>
      </section>
    </>
  );
}
