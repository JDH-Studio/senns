"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { GroupsHome } from "@/components/groups/views";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { groupKeys, groupsApi } from "@/lib/groups";

export default function StudyGroupsPage() {
  return <Suspense fallback={<LoadingState label="Loading your groups" />}><StudyGroups /></Suspense>;
}

function StudyGroups() {
  const router = useRouter();
  const client = useQueryClient();
  const list = useQuery({ queryKey: groupKeys.list, queryFn: groupsApi.list });
  // An invite link carries the code. The student still presses Join.
  const sent = useSearchParams().get("code")?.slice(0, 12) ?? "";
  const [code, setCode] = useState(sent);
  const [name, setName] = useState("");
  const open = async (id: string) => { await client.invalidateQueries({ queryKey: groupKeys.all }); router.push(`/study/groups/${id}`); };
  const join = useMutation({ mutationFn: async () => {
    const { id } = await groupsApi.join(code);
    if (!id) throw new Error("No group uses that code. Check it and try again.");
    return id;
  }, onSuccess: open });
  const create = useMutation({ mutationFn: () => groupsApi.create(name), onSuccess: ({ id }) => open(id) });
  if (list.isPending) return <LoadingState label="Loading your groups" />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  return <GroupsHome list={list.data} code={code} onCode={setCode} onJoin={() => join.mutate()} joining={join.isPending} joinError={join.error?.message}
    name={name} onName={setName} onCreate={() => create.mutate()} creating={create.isPending} createError={create.error?.message} />;
}
