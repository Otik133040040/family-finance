import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { iconButtonClass } from "./hide-amounts-button";

/** Notifikasi dalam aplikasi; badge jumlah tagihan ≤ 3 hari mulai Tahap 2 (F11). */
export function NotificationsButton({ count = 0, className }: { count?: number; className?: string }) {
  return (
    <button
      type="button"
      aria-label={count > 0 ? `Notifikasi, ${count} tagihan segera jatuh tempo` : "Notifikasi"}
      className={cn(iconButtonClass, className)}
    >
      <Icon name="notifications" className="text-title-lg" />
      {count > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-expense" />}
    </button>
  );
}
