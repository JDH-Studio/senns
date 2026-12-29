"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { newRequestKey } from "@semms/api";
import { GroupMembers, GroupShared, GroupStreak, type GroupTab } from "@/components/groups/views";
import { ScreenBar } from "@/components/shell/screen-bar";
import { ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Row } from "@/components/ui/list";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { type GroupMember, type GroupPost, groupKeys, groupsApi } from "@/lib/groups";
import { myMaterials } from "@/lib/my-materials-api";

type Ask = { kind: "leave" } | { kind: "remove"; member: GroupMember } | { kind: "report"; post: GroupPost } | { kind: "delete"; post: GroupPost };

export default function StudyGroupPage() {
  const { groupId: id } = useParams<{ groupId: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const [tab, setTab] = useState<GroupTab>("streak");
  const [text, setText] = useState("");
  const [lesson, setLesson] = useState<{ id: string; title: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState<Ask | null>(null);
  const group = useQuery({ queryKey: groupKeys.one(id), queryFn: () => groupsApi.get(id) });
  const posts = useQuery({ queryKey: groupKeys.posts(id), queryFn: () => groupsApi.posts(id), enabled: tab === "shared" });
  const notes = useQuery({ queryKey: ["my-materials"], queryFn: myMaterials.list, enabled: picking });
  const refresh = () => client.invalidateQueries({ queryKey: groupKeys.all });
  const read = useMutation({ mutationFn: groupsApi.checkIn, onSuccess: refresh });
  const remind = useMutation({ mutationFn: (user: string) => groupsApi.remind(id, user), onSettled: refresh });
  const send = useMutation({
    // The same key for the same words, so trying again never posts twice.
    mutationFn: (input: { body: string; lesson: string | null; key: string }) => groupsApi.post(id, input.body, input.lesson, input.key),
    onSuccess: async () => { setText(""); setLesson(null); setKey(newRequestKey()); await refresh(); },
  });
  const [key, setKey] = useState(() => newRequestKey());
  const confirm = useMutation({
    mutationFn: (ask: Ask) => ask.kind === "leave" ? groupsApi.leave(id) : ask.kind === "remove" ? groupsApi.removeMember(id, ask.member.id)
      : ask.kind === "report" ? groupsApi.report(ask.post.id) : groupsApi.deletePost(ask.post.id),
    onSuccess: async (_, ask) => {
      setAsking(null);
      if (ask.kind === "leave") { router.replace("/study/groups"); client.removeQueries({ queryKey: groupKeys.one(id) }); }
      await refresh();
    },
  });

  if (group.isPending) return <LoadingState label="Loading your group" />;
  if (group.isError) return <ErrorState error={group.error} onRetry={() => void group.refetch()} />;
  const data = group.data;
  const show = (next: GroupTab) => { setTab(next); window.scrollTo(0, 0); };
  const copy = () => void navigator.clipboard.writeText(`${window.location.origin}/study/groups?code=${data.code}`).then(() => setCopied(true)).catch(() => undefined);
  const words = !asking ? null : asking.kind === "leave" ? { title: "Leave this group?", description: group.data.members.length < 2 ? "You are the only person in it, so the group will be deleted." : "Your posts in it are removed. You can join again with the code.", label: "Leave" }
    : asking.kind === "remove" ? { title: `Remove ${asking.member.name}?`, description: "They cannot join this group again.", label: "Remove" }
      : asking.kind === "report" ? { title: "Report this post?", description: "You will not see it again, and an administrator will check it.", label: "Report" }
        : { title: "Delete this post?", description: "Your group will no longer see it.", label: "Delete" };
  return <>
    <ScreenBar title={data.name} back="/study/groups" />
    {tab === "streak" ? <GroupStreak group={data} onTab={show} onRemind={(user) => remind.mutate(user)} onRead={(note) => read.mutate(note)} reading={read.isPending} readError={read.error?.message} />
      : tab === "members" ? <GroupMembers group={data} onTab={show} onCopy={copy} copied={copied} onRemove={(member) => setAsking({ kind: "remove", member })} onLeave={() => setAsking({ kind: "leave" })} />
        : posts.isPending ? <LoadingState label="Loading what your group shared" />
          : posts.isError ? <ErrorState error={posts.error} onRetry={() => void posts.refetch()} />
            : <GroupShared posts={posts.data.items} onTab={show} text={text} onText={(value) => { setText(value); setKey(newRequestKey()); }}
              onSend={() => { if (text.trim()) send.mutate({ body: text.trim(), lesson: lesson?.id ?? null, key }); }} sending={send.isPending} error={send.error?.message}
              onAttach={() => setPicking(true)} attached={lesson?.title ?? null} onDetach={() => { setLesson(null); setKey(newRequestKey()); }}
              onReport={(post) => setAsking({ kind: "report", post })} onDelete={(post) => setAsking({ kind: "delete", post })} />}
    <Dialog open={picking} onOpenChange={setPicking}>
      <DialogContent>
        <DialogTitle>Share a lesson</DialogTitle>
        <DialogDescription>Your group can read the lesson and take its quiz. Your notes themselves stay with you.</DialogDescription>
        {notes.data?.items.length ? <div>{notes.data.items.map((item) => <Row key={item.id} title={item.title} sub={item.course_code ?? undefined}
          onClick={() => { setLesson({ id: item.id, title: item.title }); setKey(newRequestKey()); setPicking(false); }} />)}</div>
          : <p className="text-ink-muted">{notes.isPending ? "Loading your lessons" : "You have no lessons yet. Add your notes in My materials first."}</p>}
      </DialogContent>
    </Dialog>
    {words ? <ConfirmDialog open onOpenChange={(open) => { if (!open) { setAsking(null); confirm.reset(); } }} title={words.title} description={confirm.error?.message ?? words.description}
      confirmLabel={words.label} destructive loading={confirm.isPending} onConfirm={() => confirm.mutate(asking!)} /> : null}
  </>;
}
