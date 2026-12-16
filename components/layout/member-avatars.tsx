import { cn } from "@/lib/utils";

export type AvatarMember = { id: string; display_name: string; avatar_color: string };

const AVATAR_COLORS: Record<string, string> = {
  teal: "bg-light-primary text-light-on-primary",
  food: "bg-cat-food-bg text-cat-food-fg",
  transport: "bg-cat-transport-bg text-cat-transport-fg",
  bills: "bg-cat-bills-bg text-cat-bills-fg",
  edu: "bg-cat-edu-bg text-cat-edu-fg",
  health: "bg-cat-health-bg text-cat-health-fg",
  shopping: "bg-cat-shopping-bg text-cat-shopping-fg",
};

export const AVATAR_COLOR_KEYS = Object.keys(AVATAR_COLORS);

export function avatarColorClass(color: string) {
  return AVATAR_COLORS[color] ?? AVATAR_COLORS.teal;
}

export function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function MemberAvatar({
  member,
  size = "md",
  className,
}: {
  member: AvatarMember;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      title={member.display_name}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-headline",
        size === "sm" && "size-9 text-label-md",
        size === "md" && "size-10 text-title-sm",
        size === "lg" && "size-12 text-headline-md",
        avatarColorClass(member.avatar_color),
        className,
      )}
    >
      <span aria-hidden="true">{initialOf(member.display_name)}</span>
      <span className="sr-only">{member.display_name}</span>
    </span>
  );
}

export function MemberAvatarStack({ members, max = 4 }: { members: AvatarMember[]; max?: number }) {
  const shown = members.slice(0, max);
  const rest = members.length - shown.length;
  return (
    <div className="flex -space-x-2" role="group" aria-label="Anggota keluarga">
      {shown.map((m) => (
        <MemberAvatar key={m.id} member={m} size="sm" className="border-2 border-light-surface-container-lowest" />
      ))}
      {rest > 0 && (
        <span className="flex size-9 items-center justify-center rounded-full border-2 border-light-surface-container-lowest bg-light-surface-container text-label-md text-light-on-surface-variant">
          +{rest}
        </span>
      )}
    </div>
  );
}
