"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** /lainnya hanya untuk HP/tablet; di desktop semua menu sudah ada di sidebar (PRD §5). */
export function RedirectOnDesktop({ to = "/" }: { to?: string }) {
  const router = useRouter();
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const check = () => {
      if (media.matches) router.replace(to);
    };
    check();
    media.addEventListener("change", check);
    return () => media.removeEventListener("change", check);
  }, [router, to]);
  return null;
}
