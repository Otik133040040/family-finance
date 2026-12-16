"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

const STORAGE_KEY = "dk:hide-amounts";
const EVENT = "dk:hide-amounts-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

function readStored() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

type HideAmounts = { hidden: boolean; toggle: () => void; setHidden: (value: boolean) => void };

const HideAmountsContext = createContext<HideAmounts | null>(null);

/** Mode "sembunyikan saldo" (F6), disimpan di localStorage dan sinkron antar tab. */
export function HideAmountsProvider({ children }: { children: ReactNode }) {
  // Server & hidrasi awal: tampil (false), lalu menyesuaikan pilihan tersimpan.
  const hidden = useSyncExternalStore(subscribe, readStored, () => false);

  const setHidden = useCallback((value: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch {
      // localStorage tidak tersedia (mode privat): abaikan.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const value = useMemo(
    () => ({ hidden, setHidden, toggle: () => setHidden(!hidden) }),
    [hidden, setHidden],
  );
  return <HideAmountsContext.Provider value={value}>{children}</HideAmountsContext.Provider>;
}

/** Dipakai juga oleh grafik: label sumbu, tooltip, dan total donut ikut disembunyikan (PRD §7.1). */
export function useHideAmounts(): HideAmounts {
  const ctx = useContext(HideAmountsContext);
  if (!ctx) throw new Error("useHideAmounts harus di dalam <HideAmountsProvider>");
  return ctx;
}
