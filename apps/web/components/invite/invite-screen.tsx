"use client";

import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseRpcError } from "@semms/api";
import { Copy, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Group, Row, RowValue, Screen } from "@/components/ui/list";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { inviteUrl, type MyInvites } from "@/lib/invite";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const MESSAGE = "Study with me on Senns. Join with my link:";
const noChange = () => () => {};

export function InviteScreen() {
  const invites = useQuery({
    queryKey: ["invites"],
    queryFn: async () => {
      const { data, error, status } = await getBrowserSupabase().rpc("get_my_invites_v1");
      if (error) throw parseRpcError(error, status);
      return data as unknown as MyInvites;
    },
  });
  if (invites.isPending) return <LoadingState label="Loading your invite link…" lines={3} />;
  if (invites.isError) return <ErrorState error={invites.error} onRetry={() => void invites.refetch()} />;
  return <InviteView invites={invites.data} />;
}

export function InviteView({ invites }: { invites: MyInvites }) {
  const [notice, setNotice] = useState("");
  const origin = useSyncExternalStore(noChange, () => window.location.origin, () => "https://senns.app");
  const url = inviteUrl(origin, invites.code);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied.");
    } catch {
      setNotice("Copying is unavailable. Press and hold the link to copy it.");
    }
  }
  async function share() {
    setNotice("");
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: "Join me on Senns", text: MESSAGE, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) await copy();
    }
  }

  return <Screen narrow>
    <Group title="Your invite link" note="Send it to a classmate. When they create an account with it, they show up here." padded>
      <p className="break-all font-semibold select-all">{url.replace(/^https?:\/\//, "")}</p>
      <div className="mt-4 grid gap-2">
        <Button asChild block><a href={`https://wa.me/?text=${encodeURIComponent(`${MESSAGE} ${url}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden />Send on WhatsApp</a></Button>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => void copy()}><Copy size={18} aria-hidden />Copy link</Button>
          <Button type="button" variant="outline" onClick={() => void share()}><Share2 size={18} aria-hidden />Share</Button>
        </div>
      </div>
      {notice ? <p className="mt-3 text-ink-muted" role="status">{notice}</p> : null}
    </Group>
    <Group title={invites.joined === 1 ? "1 friend joined" : `${invites.joined} friends joined`} note={invites.joined ? undefined : "No one has joined with your link yet."}>
      {invites.people.map((person, index) => <Row key={index} title={person.name}
        trail={<RowValue>{new Date(person.joined_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" })}</RowValue>} />)}
    </Group>
  </Screen>;
}
