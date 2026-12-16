"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Icon } from "@/components/ui/icon";
import { restoreBackup } from "@/lib/actions/backup";
import { backupSchema, type Backup } from "@/lib/actions/schemas/backup";
import { formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import { card, softButton } from "./styles";

/** File backup bisa beberapa MB; di-gzip supaya muat di batas permintaan. */
async function compress(file: File): Promise<Blob> {
  if (typeof CompressionStream === "undefined") return file;
  return new Response(file.stream().pipeThrough(new CompressionStream("gzip"))).blob();
}

export function BackupPanel({ owner }: { owner: boolean }) {
  const [chosen, setChosen] = useState<{ file: File; backup: Backup } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function choose(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setError(null);
    try {
      setChosen({ file, backup: backupSchema.parse(JSON.parse(await file.text())) });
    } catch {
      setError("File ini bukan backup Dompet Keluarga, atau versinya tidak didukung");
    }
  }

  const restore = () => {
    const { file } = chosen!;
    setChosen(null);
    startTransition(async () => {
      const form = new FormData();
      form.set("file", await compress(file));
      const result = await restoreBackup(form);
      if (!result.ok) return setError(result.error);
      toast.success("Data berhasil dipulihkan");
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-gutter-lg">
      <section aria-labelledby="backup-title" className={card}>
        <h2 id="backup-title" className="font-headline text-title-lg text-light-on-surface">
          Cadangkan data
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          File berisi seluruh data keuangan keluarga, tanpa akun login dan foto struk. Simpan di tempat yang aman.
        </p>
        {/* <a> biasa: unduhan file, bukan navigasi halaman. */}
        <a href="/impor/backup" download className={softButton}>
          <Icon name="arrow_downward" className="text-title-md" /> Unduh backup (JSON)
        </a>
        <a href="/laporan/csv?periode=semua" download className={softButton}>
          <Icon name="arrow_downward" className="text-title-md" /> Unduh semua transaksi (CSV)
        </a>
      </section>

      {owner && (
        <section aria-labelledby="restore-title" className={card}>
          <h2 id="restore-title" className="font-headline text-title-lg text-light-on-surface">
            Pulihkan dari backup
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Hanya bisa untuk keluarga yang belum punya transaksi, anggaran, atau catatan lain.
          </p>
          <label
            className={cn(softButton, "cursor-pointer focus-within:ring-2 focus-within:ring-brand-teal", pending && "opacity-50")}
          >
            <Icon name="cloud_upload" className="text-title-md" /> {pending ? "Memulihkan…" : "Pilih file backup"}
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              disabled={pending}
              onChange={(e) => choose(e.target)}
            />
          </label>
          {error && (
            <p role="alert" className="font-body text-body-sm text-expense">
              {error}
            </p>
          )}
        </section>
      )}

      <AlertDialog open={chosen !== null} onOpenChange={(open) => !open && setChosen(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Pulihkan data ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {chosen &&
                `${chosen.backup.family.name}, dicadangkan ${formatTanggal(chosen.backup.exportedAt)}: ${chosen.backup.tables.transactions.length} transaksi, ${chosen.backup.tables.wallets.length} dompet. Nama keluarga, alokasi, dompet, dan kategori yang sekarang akan diganti.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={restore}>Pulihkan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
