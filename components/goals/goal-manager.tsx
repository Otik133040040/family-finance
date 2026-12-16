"use client";

import { useState } from "react";

import { iconButtonClass } from "@/components/layout/icon-button";
import { useHideAmounts } from "@/components/money/hide-amounts";
import { Money } from "@/components/money/money";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { useRunAction } from "@/components/settings/use-run-action";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { deleteGoal, setGoalCompleted } from "@/lib/actions/goals";
import { goalPercent, savingSuggestion } from "@/lib/calc/goals";
import type { DateKey } from "@/lib/dates";
import { formatBulanPendek } from "@/lib/format";
import type { Goal } from "@/lib/queries/goals";
import { cn } from "@/lib/utils";
import { ContributionDialog, GoalFormDialog, HistoryDialog, type Option } from "./goal-dialogs";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

/** Cincin progres; persen di tengah. */
function Ring({ percent }: { percent: number }) {
  return (
    <span
      role="img"
      aria-label={`Terkumpul ${percent}%`}
      className="relative flex size-16 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="3.5" className="stroke-light-surface-container" />
        <circle
          cx="18"
          cy="18"
          r="15.9155"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={`${percent} 100`}
          className={cn("stroke-brand-teal", percent === 0 && "hidden")}
        />
      </svg>
      <span className="font-label text-label-md text-light-on-surface tabular-nums">{percent}%</span>
    </span>
  );
}

function Suggestion({ goal, today }: { goal: Goal; today: DateKey }) {
  const { hidden } = useHideAmounts();
  const suggestion = savingSuggestion(goal.targetAmount, goal.saved, today, goal.targetDate);
  if (!suggestion) return <span className="text-income">Target tercapai</span>;
  return (
    <span aria-label={hidden ? "Saran nabung disembunyikan" : undefined}>
      {suggestion.lump ? "Kurang " : "Saran nabung: "}
      <Money value={suggestion.amount} />
      {!suggestion.lump && "/bln"}
    </span>
  );
}

export function GoalManager({
  goals,
  targetWallets,
  wallets,
  members,
  memberId,
  today,
}: {
  goals: Goal[];
  targetWallets: Option[];
  wallets: Option[];
  members: Option[];
  memberId: string;
  today: DateKey;
}) {
  // undefined = tertutup, null = target baru.
  const [editing, setEditing] = useState<Goal | null | undefined>(undefined);
  const [saving, setSaving] = useState<string | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const { pending, run } = useRunAction();

  const active = goals.filter((g) => !g.completed);
  const completed = goals.filter((g) => g.completed);
  // Dicari ulang dari `goals` supaya dialog ikut data terbaru setelah disimpan.
  const savingGoal = goals.find((g) => g.id === saving);
  const historyGoal = goals.find((g) => g.id === history);

  const menu = (goal: Goal) => (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Menu ${goal.name}`} className={iconButtonClass} disabled={pending}>
        <Icon name="more_vert" className="text-title-lg" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-light-surface-container-lowest">
        <DropdownMenuItem className="min-h-11" onSelect={() => setHistory(goal.id)}>
          <Icon name="receipt_long" /> Riwayat setoran
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11" onSelect={() => setEditing(goal)}>
          <Icon name="edit" /> Ubah
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-11"
          onSelect={() =>
            run(
              () => setGoalCompleted(goal.id, !goal.completed),
              goal.completed ? "Target diaktifkan" : "Target ditandai selesai",
            )
          }
        >
          <Icon name={goal.completed ? "unarchive" : "check_circle"} /> {goal.completed ? "Aktifkan lagi" : "Tandai selesai"}
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11 text-expense" onSelect={() => setDeleting(goal)}>
          <Icon name="delete" /> Hapus
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const heading = (goal: Goal) => (
    <div className="flex items-center gap-gutter-sm">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-teal-soft text-light-primary">
        <Icon name={goal.icon} className="text-title-md" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-headline text-title-md text-light-on-surface">{goal.name}</span>
        <span className="block font-body text-body-sm text-light-on-surface-variant">
          {formatBulanPendek(goal.targetDate.slice(0, 7))}
        </span>
      </span>
      {menu(goal)}
    </div>
  );

  const amounts = (goal: Goal) => (
    <p className="font-body text-body-md text-light-on-surface-variant">
      <Money value={goal.saved} className="font-headline text-title-md text-light-on-surface" /> /{" "}
      <Money value={goal.targetAmount} />
    </p>
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section aria-label="Ringkasan target" className={cn(card, "flex flex-wrap items-center justify-between gap-gutter-md p-gutter-lg")}>
        <div>
          <p className="font-label text-label-md text-light-on-surface-variant">Total Terkumpul</p>
          <Money value={active.reduce((sum, g) => sum + g.saved, 0)} className="font-headline text-headline-lg text-light-on-surface" />
          <p className="font-body text-body-sm text-light-on-surface-variant">{active.length} target aktif keluarga</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm"
        >
          <Icon name="add" className="text-title-md" /> Tambah target
        </button>
      </section>

      {active.length === 0 ? (
        <div className={cn(card, "flex flex-col items-center gap-gutter-sm p-gutter-xl text-center")}>
          <Icon name="savings" className="text-display-lg text-brand-teal" />
          <p className="font-headline text-title-md text-light-on-surface">Belum ada target aktif</p>
          <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">
            Buat target seperti dana darurat, pendidikan anak, atau liburan.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
          {active.map((goal) => (
            <li key={goal.id} className={cn(card, "flex min-w-0 flex-col gap-gutter-md p-gutter-md")}>
              {heading(goal)}
              <div className="flex items-center gap-gutter-md">
                <Ring percent={goalPercent(goal.targetAmount, goal.saved)} />
                {amounts(goal)}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                <Suggestion goal={goal} today={today} />
              </p>
              <button
                type="button"
                onClick={() => setSaving(goal.id)}
                aria-label={`Setor ke ${goal.name}`}
                className="inline-flex h-11 items-center justify-center rounded-md bg-brand-teal-soft font-label text-label-lg text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
              >
                Setor
              </button>
            </li>
          ))}
        </ul>
      )}

      {completed.length > 0 && (
        <section aria-labelledby="selesai" className="flex flex-col gap-gutter-sm">
          <h2 id="selesai" className="font-headline text-title-md text-light-on-surface">
            Selesai
          </h2>
          <ul className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
            {completed.map((goal) => (
              <li key={goal.id} className={cn(card, "flex min-w-0 flex-col gap-gutter-sm p-gutter-md")}>
                {heading(goal)}
                {amounts(goal)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing !== undefined && (
        <GoalFormDialog goal={editing} targetWallets={targetWallets} today={today} onClose={() => setEditing(undefined)} />
      )}
      {savingGoal && (
        <ContributionDialog
          goal={savingGoal}
          wallets={wallets}
          members={members}
          memberId={memberId}
          today={today}
          onClose={() => setSaving(null)}
        />
      )}
      {historyGoal && <HistoryDialog goal={historyGoal} members={members} onClose={() => setHistory(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        title={`Hapus ${deleting?.name}?`}
        description="Riwayat setorannya ikut terhapus. Transfer yang sudah tercatat tetap ada."
        confirmLabel="Hapus"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) run(() => deleteGoal(deleting.id), "Target dihapus");
          setDeleting(null);
        }}
      />
    </div>
  );
}
