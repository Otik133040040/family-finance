"use client";

import { useSyncExternalStore } from "react";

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

function setHidden(value: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // localStorage tidak tersedia (mode privat): abaikan.
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * Mode "sembunyikan saldo" (F6), disimpan di localStorage dan sinkron antar tab.
 * Dipakai juga oleh grafik: label sumbu, tooltip, dan total donut ikut disembunyikan (PRD §7.1).
 *
 * Tiap komponen membaca store sendiri (bukan lewat context): bagian yang dihidrasi belakangan
 * (di dalam Suspense) harus mulai dari nilai server yang sama, lalu baru menyesuaikan.
 */
export function useHideAmounts() {
  const hidden = useSyncExternalStore(subscribe, readStored, () => false);
  return { hidden, setHidden, toggle: () => setHidden(!hidden) };
}
