"use client";

import { useEffect, useState } from "react";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { control, FormDialog, SelectField, useSubmit } from "@/components/forms/form-dialog";
import { AmountField } from "@/components/money/amount-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DateField } from "@/components/transactions/date-field";
import { addHolding, recordTrade, setHoldingValue, syncGoldValue, updateHolding } from "@/lib/actions/investments";
import {
  HOLDING_NAME_MAX,
  holdingSchema,
  newHoldingSchema,
  tradeSchema,
  valueSchema,
} from "@/lib/actions/schemas/investment";
import { goldSourceText, goldValue, canSyncGold, type GoldPrice, type GoldSourceId } from "@/lib/calc/gold";
import { formatRupiah } from "@/lib/format";
import { ok } from "@/lib/errors";
import {
  ASSET_TYPE_META,
  ASSET_TYPES,
  formatQuantity,
  parseQuantity,
  UNIT_LABELS,
  type AssetType,
} from "@/lib/calc/investments";
import type { DateKey } from "@/lib/dates";
import type { Holding } from "@/lib/queries/investments";

export type Option = { id: string; name: string };

const NEW_PRODUCT = "new";

/** Nama, jenis, satuan: dipakai Tambah aset, Ubah, dan Beli produk baru. */
function useIdentity(holding?: Holding) {
  const [name, setName] = useState(holding?.name ?? "");
  const [assetType, setAssetType] = useState<AssetType>(holding?.assetType ?? "reksa_dana");
  const [unitLabel, setUnitLabel] = useState(holding?.unitLabel ?? ASSET_TYPE_META.reksa_dana.unit);
  return {
    values: { name, assetType, unitLabel },
    fields: (error: (key: string) => string | undefined) => (
      <>
        <TextField
          label="Nama produk"
          placeholder="Mis. Emas Antam, BBCA"
          maxLength={HOLDING_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={error("name")}
        />
        <SelectField
          label="Jenis"
          value={assetType}
          onChange={(v) => {
            setAssetType(v as AssetType);
            setUnitLabel(ASSET_TYPE_META[v as AssetType].unit);
          }}
          options={ASSET_TYPES.map((id) => ({ id, name: ASSET_TYPE_META[id].label }))}
        />
        <SelectField
          label="Satuan"
          value={unitLabel}
          onChange={setUnitLabel}
          options={UNIT_LABELS.map((id) => ({ id, name: id }))}
        />
      </>
    ),
  };
}

function QuantityField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <TextField
      label={label}
      inputMode="decimal"
      autoComplete="off"
      placeholder="0"
      hint="Boleh dikosongkan. Desimal pakai koma."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
    />
  );
}

const toQuantity = (text: string) => parseQuantity(text) ?? Number.NaN;

function DateRow({
  label,
  value,
  today,
  onChange,
}: {
  label: string;
  value: DateKey;
  today: DateKey;
  onChange: (value: DateKey) => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-md text-light-on-surface-variant">{label}</span>
      <DateField value={value} today={today} onChange={onChange} className={`${control} flex items-center gap-gutter-sm`} />
    </div>
  );
}

export function HoldingDialog({
  holding,
  investmentWallets,
  onClose,
}: {
  /** null = tambah aset yang sudah dimiliki. */
  holding: Holding | null;
  investmentWallets: Option[];
  onClose: () => void;
}) {
  const identity = useIdentity(holding ?? undefined);
  const [walletId, setWalletId] = useState(investmentWallets[0]?.id ?? "");
  const [quantity, setQuantity] = useState("");
  const [cost, setCost] = useState<number | null>(null);
  const [value, setValue] = useState<number | null>(null);
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (holding) {
      const input = identity.values;
      return submit(holdingSchema.safeParse(input), () => updateHolding(holding.id, input), "Aset disimpan");
    }
    const input = {
      ...identity.values,
      walletId,
      quantity: toQuantity(quantity),
      cost: cost ?? 0,
      value: value ?? cost ?? 0,
    };
    submit(newHoldingSchema.safeParse(input), () => addHolding(input), "Aset ditambahkan");
  };

  return (
    <FormDialog
      title={holding ? "Ubah aset" : "Tambah aset yang sudah dimiliki"}
      description={
        holding
          ? "Nilai dan jumlah berubah lewat Beli, Jual, atau Perbarui nilai."
          : "Tidak memotong kas. Untuk pembelian baru, pakai tombol Beli."
      }
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        {identity.fields(fieldError)}
        {!holding && (
          <>
            <SelectField
              label="Dompet investasi"
              value={walletId}
              onChange={setWalletId}
              options={investmentWallets}
              error={fieldError("walletId")}
            />
            <QuantityField label="Jumlah dimiliki" value={quantity} onChange={setQuantity} error={fieldError("quantity")} />
            <AmountField label="Modal (Rp)" value={cost} onChange={setCost} error={fieldError("cost")} />
            <AmountField
              label="Nilai saat ini (Rp)"
              hint="Kosong = sama dengan modal."
              value={value}
              onChange={setValue}
              error={fieldError("value")}
            />
          </>
        )}
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan aset
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function TradeDialog({
  kind,
  holding,
  holdings,
  investmentWallets,
  otherWallets,
  today,
  onClose,
}: {
  kind: "buy" | "sell";
  holding: Holding | null;
  holdings: Holding[];
  investmentWallets: Option[];
  otherWallets: Option[];
  today: DateKey;
  onClose: () => void;
}) {
  const buying = kind === "buy";
  const [holdingId, setHoldingId] = useState(
    holding?.id ?? (buying && !holdings.length ? NEW_PRODUCT : (holdings[0]?.id ?? "")),
  );
  const identity = useIdentity();
  const [walletId, setWalletId] = useState(investmentWallets[0]?.id ?? "");
  const [amount, setAmount] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState<DateKey>(today);
  const [chosenOther, setOtherWalletId] = useState("");
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const isNew = holdingId === NEW_PRODUCT;
  const selected = holdings.find((h) => h.id === holdingId);
  // Dompet investasi yang dipakai transaksi ini; sumber/tujuan dana bisa dompet lain mana pun (termasuk dompet investasi lain).
  const tradeWalletId = isNew ? walletId : (selected?.walletId ?? "");
  const tradeWalletName = investmentWallets.find((w) => w.id === tradeWalletId)?.name ?? "dompet investasi";
  const sources = otherWallets.filter((w) => w.id !== tradeWalletId);
  const otherWalletId = sources.some((w) => w.id === chosenOther) ? chosenOther : "";
  const unit = isNew ? identity.values.unitLabel : (selected?.unitLabel ?? "Unit");

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      holdingId: isNew ? null : holdingId || null,
      product: isNew ? { ...identity.values, walletId } : null,
      kind,
      amount: amount ?? 0,
      quantity: toQuantity(quantity),
      date,
      otherWalletId: otherWalletId || null,
    };
    submit(tradeSchema.safeParse(input), () => recordTrade(input), buying ? "Pembelian dicatat" : "Penjualan dicatat");
  };

  const options = holdings.map((h) => ({ id: h.id, name: h.name }));
  if (buying) options.push({ id: NEW_PRODUCT, name: "+ Produk baru" });

  return (
    <FormDialog
      title={buying ? "Beli investasi" : "Jual investasi"}
      description={buying ? "Kas berkurang, nilai aset bertambah." : "Nilai aset berkurang, kas bertambah."}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <SelectField label="Aset" value={holdingId} onChange={setHoldingId} options={options} error={fieldError("holdingId")} />
        {isNew && (
          <>
            {identity.fields((key) => fieldError(`product.${key}`))}
            <SelectField label="Aset disimpan di" value={walletId} onChange={setWalletId} options={investmentWallets} />
          </>
        )}
        <AmountField
          label={buying ? "Total beli (Rp)" : "Total diterima (Rp)"}
          value={amount}
          onChange={setAmount}
          error={fieldError("amount")}
        />
        <QuantityField label={`Jumlah (${unit})`} value={quantity} onChange={setQuantity} error={fieldError("quantity")} />
        {!buying && selected && selected.quantity > 0 && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Dimiliki {formatQuantity(selected.quantity)} {selected.unitLabel}
          </p>
        )}
        <SelectField
          label={buying ? "Uang pembelian diambil dari" : "Hasil jual masuk ke"}
          value={otherWalletId}
          onChange={setOtherWalletId}
          options={[
            {
              id: "",
              name: buying ? `Kas yang sudah ada di ${tradeWalletName}` : `Tetap di ${tradeWalletName} (jadi kas)`,
            },
            ...sources.map((w) => ({
              id: w.id,
              name: buying ? `Dari ${w.name} (otomatis dicatat transfer)` : `Ke ${w.name} (otomatis dicatat transfer)`,
            })),
          ]}
        />
        {buying && otherWalletId === "" && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Pembelian mengurangi kas yang sudah ada di {tradeWalletName}. Jika kasnya kurang, atau uangnya ada di dompet lain,
            pilih dompetnya di atas.
          </p>
        )}
        <DateRow label="Tanggal" value={date} today={today} onChange={setDate} />
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          {buying ? "Simpan pembelian" : "Simpan penjualan"}
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

const tabClass =
  "h-11 flex-1 rounded-sm font-label text-label-lg text-light-on-surface-variant transition-colors duration-state-change data-[state=active]:bg-light-surface-container-lowest data-[state=active]:text-light-primary data-[state=active]:shadow-sm";

export function ValueDialog({ holding, today, onClose }: { holding: Holding; today: DateKey; onClose: () => void }) {
  const canSync = canSyncGold(holding);
  return (
    <FormDialog
      title={`Perbarui nilai ${holding.name}`}
      description={
        canSync ? "Isi sendiri, atau ambil otomatis dari harga emas hari ini." : "Isi nilai total aset ini, bukan harga per satuan."
      }
      onClose={onClose}
    >
      {canSync ? (
        <Tabs defaultValue="sinkron" className="flex flex-col gap-gutter-md">
          <TabsList className="grid h-auto w-full group-data-horizontal/tabs:h-auto grid-cols-2 gap-gutter-xs rounded-md bg-light-surface-container-low p-gutter-xs">
            <TabsTrigger value="sinkron" className={tabClass}>
              Harga emas hari ini
            </TabsTrigger>
            <TabsTrigger value="manual" className={tabClass}>
              Isi sendiri
            </TabsTrigger>
          </TabsList>
          <TabsContent value="sinkron">
            <GoldSyncForm holding={holding} onClose={onClose} />
          </TabsContent>
          <TabsContent value="manual">
            <ManualValueForm holding={holding} today={today} onClose={onClose} />
          </TabsContent>
        </Tabs>
      ) : (
        <ManualValueForm holding={holding} today={today} onClose={onClose} />
      )}
    </FormDialog>
  );
}

function ManualValueForm({ holding, today, onClose }: { holding: Holding; today: DateKey; onClose: () => void }) {
  const [value, setValue] = useState<number | null>(holding.currentValue);
  const [date, setDate] = useState<DateKey>(today);
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { holdingId: holding.id, value: value ?? 0, date };
    submit(valueSchema.safeParse(input), () => setHoldingValue(input), "Nilai diperbarui");
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={error} />
      <AmountField label="Nilai saat ini (Rp)" value={value} onChange={setValue} error={fieldError("value")} />
      <DateRow label="Per tanggal" value={date} today={today} onChange={setDate} />
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        Simpan nilai
      </SubmitButton>
    </form>
  );
}

type GoldState = { status: "loading" } | { status: "error" } | { status: "ready"; prices: GoldPrice[] };

function GoldSyncForm({ holding, onClose }: { holding: Holding; onClose: () => void }) {
  const [state, setState] = useState<GoldState>({ status: "loading" });
  const [sourceId, setSourceId] = useState<GoldSourceId | null>(null);
  const { pending, error, submit } = useSubmit(onClose);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/investasi/harga-emas", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("gagal"))))
      .then((json: { prices: GoldPrice[] }) => {
        setState({ status: "ready", prices: json.prices });
        setSourceId((current) => current ?? json.prices[0]?.id ?? null);
      })
      .catch((e: unknown) => {
        if (!(e instanceof DOMException && e.name === "AbortError")) setState({ status: "error" });
      });
    return () => controller.abort();
  }, []);

  const prices = state.status === "ready" ? state.prices : [];
  const chosen = prices.find((p) => p.id === sourceId) ?? null;

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!sourceId) return;
    const input = { holdingId: holding.id, sourceId };
    submit(
      { success: true },
      async () => {
        const result = await syncGoldValue(input);
        return result.ok ? ok() : result;
      },
      "Nilai diperbarui",
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={error} />
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Nilai dihitung otomatis: jumlah gram ({formatQuantity(holding.quantity)} gram) × harga beli kembali per gram. Pilih
        acuan harganya.
      </p>

      {state.status === "loading" && (
        <p className="font-body text-body-md text-light-on-surface-variant">Mengambil harga emas hari ini…</p>
      )}
      {state.status === "error" && (
        <p className="rounded-md bg-light-error-container p-gutter-md font-body text-body-sm text-light-on-error-container">
          Harga emas belum bisa diambil. Coba lagi nanti, atau pakai tab &ldquo;Isi sendiri&rdquo;.
        </p>
      )}
      {state.status === "ready" && prices.length === 0 && (
        <p className="rounded-md bg-light-error-container p-gutter-md font-body text-body-sm text-light-on-error-container">
          Belum ada harga yang tersedia dari sumbernya. Coba lagi nanti, atau pakai tab &ldquo;Isi sendiri&rdquo;.
        </p>
      )}

      {prices.length > 0 && (
        <div role="radiogroup" aria-label="Acuan harga emas" className="flex flex-col gap-gutter-sm">
          {prices.map((p) => {
            const selected = p.id === sourceId;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setSourceId(p.id)}
                className={`flex min-h-11 items-center justify-between gap-gutter-md rounded-md border p-gutter-md text-left ${
                  selected
                    ? "border-light-primary bg-light-primary-container/20"
                    : "border-light-outline-variant bg-light-surface-container-lowest"
                }`}
              >
                <span className="min-w-0">
                  <span className="block font-label text-label-lg text-light-on-surface">{p.label}</span>
                  <span className="block font-body text-body-sm text-light-on-surface-variant">{goldSourceText(p)}</span>
                </span>
                <span className="shrink-0 text-right font-body text-body-md tabular-nums text-light-on-surface">
                  {formatRupiah(p.buyback)}
                  <span className="block text-body-sm text-light-on-surface-variant">per gram</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {chosen && (
        <div className="rounded-md bg-light-surface-container-low p-gutter-md font-body text-body-md tabular-nums">
          {formatQuantity(holding.quantity)} gram × {formatRupiah(chosen.buyback)} ={" "}
          <strong>{formatRupiah(goldValue(chosen, holding.quantity))}</strong>
        </div>
      )}

      <p className="font-body text-body-sm text-light-on-surface-variant">
        Harga beli kembali adalah harga yang biasanya diterima bila emas dijual kembali ke toko. Nilainya lebih rendah
        dari harga beli, jadi emas yang baru dibeli bisa tampak rugi. Harga diambil dari situs pihak ketiga dan hanya
        perkiraan.
      </p>

      <SubmitButton pending={pending || state.status === "loading"} pendingText={pending ? "Menyimpan…" : "Mengambil harga…"}>
        Pakai nilai ini
      </SubmitButton>
    </form>
  );
}
