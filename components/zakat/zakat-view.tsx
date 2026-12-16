"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { control, FormDialog, SelectField, useSubmit } from "@/components/forms/form-dialog";
import { AmountField } from "@/components/money/amount-input";
import { useHideAmounts } from "@/components/money/hide-amounts";
import { Money } from "@/components/money/money";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { useRunAction } from "@/components/settings/use-run-action";
import { DateField } from "@/components/transactions/date-field";
import { Icon } from "@/components/ui/icon";
import { RECIPIENT_MAX, zakatRecordSchema } from "@/lib/actions/schemas/zakat";
import { deleteZakatRecord, recordZakat, saveZakatSettings } from "@/lib/actions/zakat";
import {
  NISAB_GOLD_GRAMS,
  totalsByKind,
  ZAKAT_KINDS,
  ZAKAT_LABELS,
  zakatFitrah,
  zakatMaal,
  type ZakatKind,
} from "@/lib/calc/zakat";
import type { DateKey } from "@/lib/dates";
import { formatTanggal } from "@/lib/format";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import type { getZakatPage, ZakatRecord } from "@/lib/queries/zakat";
import { cn } from "@/lib/utils";

type Page = Awaited<ReturnType<typeof getZakatPage>>;
type Draft = { kind: ZakatKind; amount: number | null };

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";
const title = "font-headline text-title-lg text-light-on-surface";
const muted = "font-body text-body-sm text-light-on-surface-variant";
const soft =
  "inline-flex h-11 items-center justify-center gap-gutter-xs rounded-md bg-brand-teal-soft px-gutter-lg font-label text-label-lg text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-50";

function Calculator({ page, people, onPay }: { page: Page; people: number; onPay: (draft: Draft) => void }) {
  const [goldPrice, setGoldPrice] = useState(page.goldPrice);
  const [assets, setAssets] = useState<number | null>(page.assets);
  const [debts, setDebts] = useState<number | null>(page.dueDebts);
  const [count, setCount] = useState(String(people));
  const [perPerson, setPerPerson] = useState(page.fitrahPerPerson);
  const [pending, startTransition] = useTransition();
  const { hidden } = useHideAmounts();

  const maal = zakatMaal(assets ?? 0, debts ?? 0, goldPrice ?? 0);
  const fitrah = zakatFitrah(Number(count), perPerson ?? 0);

  const save = () =>
    startTransition(async () => {
      const result = await saveZakatSettings({ goldPrice, fitrahPerPerson: perPerson });
      if (result.ok) toast.success("Harga emas & nominal fitrah disimpan");
      else toast.error(result.error);
    });

  return (
    <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-2">
      <section aria-labelledby="maal" className={cn(card, "flex flex-col gap-gutter-md p-gutter-lg")}>
        <h2 id="maal" className={title}>
          Kalkulator zakat maal
        </h2>
        {hidden ? (
          // Isian berisi nominal harta, jadi seluruhnya ditutup saat saldo disembunyikan.
          <p className={muted}>Saldo sedang disembunyikan. Tampilkan saldo untuk memakai kalkulator.</p>
        ) : (
          <>
          <AmountField label="Harga emas per gram (Rp)" value={goldPrice} onChange={setGoldPrice} />
          <AmountField label="Harta (Rp)" hint="Awalnya dari data aplikasi. Boleh diubah." value={assets} onChange={setAssets} />
          <AmountField
            label="Utang jatuh tempo (Rp)"
            hint="Awalnya utang yang lewat atau jatuh tempo dalam 30 hari."
            value={debts}
            onChange={setDebts}
          />
          <div className="rounded-md bg-light-surface-container-low p-gutter-md" aria-live="polite">
            {!goldPrice ? (
              <p className={muted}>Isi harga emas untuk menghitung nisab.</p>
            ) : (
              <>
                <p className={muted}>
                  Nisab ({NISAB_GOLD_GRAMS} gram emas): <Money value={maal.nisab} />
                </p>
                <p className={muted}>{maal.obliged ? "Mencapai nisab. Zakat 2,5%:" : "Belum mencapai nisab."}</p>
                <Money value={maal.zakat} className="font-headline text-headline-md text-light-on-surface" />
              </>
            )}
          </div>
          <p className={muted}>
            Zakat maal berlaku untuk harta yang sudah dimiliki setahun (haul). Aplikasi tidak memeriksanya; kalkulator ini hanya
            alat bantu.
          </p>
          <button type="button" disabled={!maal.obliged} onClick={() => onPay({ kind: "maal", amount: maal.zakat })} className={soft}>
            Catat zakat maal
          </button>
          </>
        )}
      </section>

      <section aria-labelledby="fitrah" className={cn(card, "flex flex-col gap-gutter-md p-gutter-lg")}>
        <h2 id="fitrah" className={title}>
          Zakat fitrah
        </h2>
        <TextField
          label="Jumlah jiwa"
          inputMode="numeric"
          value={count}
          onChange={(e) => setCount(e.target.value.replace(/\D/g, "").slice(0, 3))}
        />
        <AmountField label="Nominal per jiwa (Rp)" value={perPerson} onChange={setPerPerson} />
        <div className="rounded-md bg-light-surface-container-low p-gutter-md" aria-live="polite">
          <p className={muted}>Total zakat fitrah</p>
          <Money value={fitrah} className="font-headline text-headline-md text-light-on-surface" />
        </div>
        <button type="button" disabled={!fitrah} onClick={() => onPay({ kind: "fitrah", amount: fitrah })} className={soft}>
          Catat zakat fitrah
        </button>
        <button type="button" disabled={pending} onClick={save} className="min-h-11 font-label text-label-md text-light-primary">
          Simpan harga emas &amp; nominal per jiwa
        </button>
      </section>
    </div>
  );
}

function RecordDialog({ draft, form, onClose }: { draft: Draft; form: TransactionFormData; onClose: () => void }) {
  const categories = form.categories.filter((c) => c.kind === "expense");
  const [kind, setKind] = useState<ZakatKind>(draft.kind);
  const [amount, setAmount] = useState(draft.amount);
  const [date, setDate] = useState<DateKey>(form.today);
  const [recipient, setRecipient] = useState("");
  const [walletId, setWalletId] = useState(form.wallets[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories.find((c) => c.name === "Zakat & Sedekah")?.id ?? "");
  const [memberId, setMemberId] = useState(form.memberId);
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      kind,
      amount: amount ?? 0,
      date,
      recipient,
      walletId: walletId || null,
      categoryId: walletId ? categoryId || null : null,
      memberId,
    };
    submit(zakatRecordSchema.safeParse(input), () => recordZakat(input), "Pembayaran dicatat");
  };

  return (
    <FormDialog title="Catat pembayaran" description="Zakat, sedekah, atau infak yang sudah ditunaikan." onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <SelectField
          label="Jenis"
          value={kind}
          onChange={(v) => setKind(v as ZakatKind)}
          options={ZAKAT_KINDS.map((id) => ({ id, name: ZAKAT_LABELS[id] }))}
        />
        <AmountField label="Nominal (Rp)" value={amount} onChange={setAmount} error={fieldError("amount")} />
        <TextField
          label="Penerima (opsional)"
          maxLength={RECIPIENT_MAX}
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          error={fieldError("recipient")}
        />
        <SelectField
          label="Dibayar dari"
          value={walletId}
          onChange={setWalletId}
          options={[{ id: "", name: "Catat saja, tanpa pengeluaran" }, ...form.wallets]}
        />
        {walletId && (
          <>
            <SelectField
              label="Kategori"
              placeholder="Pilih kategori"
              value={categoryId}
              onChange={setCategoryId}
              options={categories}
              error={fieldError("categoryId")}
            />
            <SelectField label="Anggota" value={memberId} onChange={setMemberId} options={form.members} />
          </>
        )}
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">Tanggal</span>
          <DateField value={date} today={form.today} onChange={setDate} className={`${control} flex items-center gap-gutter-sm`} />
        </div>
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function ZakatView({ page, form }: { page: Page; form: TransactionFormData }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<ZakatRecord | null>(null);
  const [year, setYear] = useState(page.year);
  const { pending, run } = useRunAction();

  const years = [...new Set([page.year, ...page.records.map((r) => r.date.slice(0, 4))])].sort().reverse();
  const { totals, total } = totalsByKind(page.records, year);
  const records = page.records.filter((r) => r.date.startsWith(year));
  const label = (date: string) => formatTanggal(`${date}T12:00:00+07:00`);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section aria-labelledby="ringkasan" className={cn(card, "flex flex-col gap-gutter-md p-gutter-lg")}>
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <h2 id="ringkasan" className="font-label text-label-md text-light-on-surface-variant">
              Total tahun {year}
            </h2>
            <Money value={total} className="font-headline text-headline-lg text-light-on-surface" />
          </div>
          <div className="flex flex-wrap items-end gap-gutter-sm">
            {years.length > 1 && (
              <SelectField label="Tahun" value={year} onChange={setYear} options={years.map((y) => ({ id: y, name: y }))} />
            )}
            <button
              type="button"
              onClick={() => setDraft({ kind: "sedekah", amount: null })}
              className="inline-flex h-12 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm"
            >
              <Icon name="add" className="text-title-md" /> Catat pembayaran
            </button>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-gutter-sm md:grid-cols-4">
          {ZAKAT_KINDS.map((kind) => (
            <div key={kind}>
              <dt className={muted}>{ZAKAT_LABELS[kind]}</dt>
              <dd>
                <Money value={totals[kind]} className="font-headline text-title-sm text-light-on-surface" />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <Calculator page={page} people={form.members.length} onPay={setDraft} />

      <section aria-labelledby="riwayat" className={cn(card, "p-gutter-md md:p-gutter-lg")}>
        <h2 id="riwayat" className={title}>
          Riwayat {year}
        </h2>
        {records.length === 0 ? (
          <p className={cn(muted, "py-gutter-md")}>Belum ada catatan.</p>
        ) : (
          <ul className="divide-y divide-light-outline-variant">
            {records.map((r) => (
              <li key={r.id} className="flex items-center gap-gutter-sm py-gutter-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-headline text-title-sm text-light-on-surface">
                    {ZAKAT_LABELS[r.kind]}
                    {r.recipient && ` · ${r.recipient}`}
                  </span>
                  <span className={cn(muted, "block")}>
                    {label(r.date)}
                    {r.hasTransaction && " · tercatat di Transaksi"}
                  </span>
                </span>
                <Money value={r.amount} className="font-headline text-title-sm text-light-on-surface" />
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setDeleting(r)}
                  aria-label={`Hapus ${ZAKAT_LABELS[r.kind]} ${label(r.date)}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal disabled:opacity-50"
                >
                  <Icon name="delete" className="text-title-md" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {draft && <RecordDialog draft={draft} form={form} onClose={() => setDraft(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        title="Hapus catatan ini?"
        description={
          deleting?.hasTransaction ? "Transaksi pengeluarannya ikut terhapus." : "Catatan ini akan dihapus permanen."
        }
        confirmLabel="Hapus"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) run(() => deleteZakatRecord(deleting.id), "Catatan dihapus");
          setDeleting(null);
        }}
      />
    </div>
  );
}
