"use client";

import Link from "next/link";
import { useTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { signOut } from "@/lib/actions/auth";
import { MemberAvatarStack, type AvatarMember } from "./member-avatars";

const item = "min-h-11 gap-gutter-md px-gutter-md font-label text-label-lg";

/** Tablet & desktop: avatar anggota membuka menu Pengaturan dan Keluar. */
export function AccountMenu({ members, name, familyName }: { members: AvatarMember[]; name: string; familyName: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menu akun"
        className="flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
      >
        <MemberAvatarStack members={members} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 bg-light-surface-container-lowest">
        <DropdownMenuLabel className="px-gutter-md">
          <span className="block truncate font-headline text-title-sm text-light-on-surface">{name}</span>
          <span className="block truncate font-body text-body-sm text-light-on-surface-variant">{familyName}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={item}>
          <Link href="/panduan">
            <Icon name="help" className="text-title-md" /> Panduan
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={item}>
          <Link href="/pengaturan">
            <Icon name="settings" className="text-title-md" /> Pengaturan
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className={`${item} text-expense focus:bg-expense-container focus:text-expense`}
          disabled={pending}
          onSelect={() => startTransition(() => signOut())}
        >
          <Icon name="logout" className="text-title-md" /> Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
