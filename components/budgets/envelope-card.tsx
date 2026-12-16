import { Money } from "@/components/money/money";
import type { Allocation, Bucket, Envelope } from "@/lib/calc/allocation";
import { cn } from "@/lib/utils";
import { AllocationDialog } from "./allocation-dialog";

const BUCKET_META: Record<Bucket, { label: string; color: string }> = {
  kebutuhan: { label: "Kebutuhan", color: "text-light-primary" },
  tabungan: { label: "Tabungan", color: "text-income" },
  investasi: { label: "Investasi", color: "text-transfer" },
  keinginan: { label: "Keinginan", color: "text-warning" },
};

/** Alokasi gaji: 2×2 di HP/tablet, daftar amplop di desktop. */
export function EnvelopeCard({
  income,
  envelopes,
  allocation,
  canEdit,
}: {
  income: number;
  envelopes: Envelope[];
  allocation: Allocation;
  canEdit: boolean;
}) {
  return (
    <article className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-card">
      <div className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
        <div className="min-w-0">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Total Pemasukan
          </p>
          <p className="font-headline text-headline-md text-light-on-surface">
            <Money value={income} />
          </p>
        </div>
        {canEdit ? (
          <AllocationDialog allocation={allocation} />
        ) : (
          <span className="rounded-full bg-brand-teal-soft px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary tabular-nums">
            Aturan {envelopes.map((e) => e.percent).join("/")}
          </span>
        )}
      </div>

      {income === 0 && (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Catat pemasukan untuk melihat alokasi.
        </p>
      )}

      <ul className="grid grid-cols-2 gap-gutter-sm lg:grid-cols-1 lg:gap-gutter-md">
        {envelopes.map((e) => (
          <li
            key={e.bucket}
            className="flex flex-col justify-between gap-gutter-xs rounded-md bg-light-surface-container-low p-gutter-md lg:flex-row lg:items-center lg:gap-gutter-md"
          >
            <div>
              <p className="font-headline text-title-sm text-light-on-surface">
                {BUCKET_META[e.bucket].label}{" "}
                <span className="tabular-nums">({e.percent}%)</span>
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Alokasi <Money value={e.allocated} />
              </p>
            </div>
            <p
              className={cn(
                "font-headline text-title-sm",
                e.remaining < 0 ? "text-expense" : BUCKET_META[e.bucket].color,
              )}
            >
              {e.remaining < 0 ? "Lebih " : "Sisa "}
              <Money value={Math.abs(e.remaining)} />
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}
