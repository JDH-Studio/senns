import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { RememberInvite } from "@/components/invite/invite-memory";
import { InviteWelcome } from "@/components/invite/invite-welcome";
import { INVITE_CODE } from "@/lib/invite";
import { socialMetadata } from "@/lib/social-preview";
import { getServerSupabase } from "@/lib/supabase/server";

type Props = { params: Promise<{ code: string }> };

const getInvite = cache(async (code: string) => {
  if (!INVITE_CODE.test(code)) return null;
  const supabase = await getServerSupabase();
  const { data } = await supabase.rpc("get_invite_v1", { p_code: code });
  return data as unknown as { name: string | null } | null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const invite = await getInvite(code);
  const title = `${invite?.name ?? "A classmate"} invited you to Senns`;
  return { title, robots: { index: false, follow: false }, ...socialMetadata(title, "Study. Compete. Rise.", `/i/${encodeURIComponent(code)}`) };
}

export default async function InvitePage({ params }: Props) {
  const { code } = await params;
  const [invite, supabase] = await Promise.all([getInvite(code), getServerSupabase()]);
  if (!invite) notFound();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims.sub);
  return <>
    {signedIn ? null : <RememberInvite code={code.toUpperCase()} />}
    <InviteWelcome name={invite.name} signedIn={signedIn} />
  </>;
}
