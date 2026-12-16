import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { InviteCode } from "@/components/settings/invite-code";
import { MemberManager } from "@/components/settings/member-manager";
import { getFamilyMembers } from "@/lib/queries/members";
import { isOwner, requireMember } from "@/lib/queries/session";

export const metadata: Metadata = { title: "Anggota Keluarga" };

export default async function MembersPage() {
  const [session, members] = await Promise.all([
    requireMember(),
    getFamilyMembers(),
  ]);
  const owner = isOwner(session);
  return (
    <>
      <PageHeader title="Anggota Keluarga" description={session.family.name} />
      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-2">
        <MemberManager
          members={members}
          canManage={owner}
          selfId={session.member.id}
        />
        <InviteCode code={session.family.invite_code} canRegenerate={owner} />
      </div>
    </>
  );
}
