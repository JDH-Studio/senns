"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/states";
import { groupKeys, groupsApi } from "@/lib/groups";

export const groupReportsKey = [...groupKeys.all, "reports"] as const;
export const useGroupReports = () => useQuery({ queryKey: groupReportsKey, queryFn: groupsApi.reports, refetchInterval: 60_000, retry: false });

/** Posts that members of a study group reported. Nothing shows when there are none. */
export function AdminGroupReports() {
  const client = useQueryClient();
  const reports = useGroupReports();
  const decide = useMutation({ mutationFn: ({ id, keep }: { id: string; keep: boolean }) => groupsApi.decide(id, keep), onSettled: () => client.invalidateQueries({ queryKey: groupReportsKey }) });
  if (reports.isError) return <InlineError error={reports.error} />;
  if (!reports.data?.items.length) return null;
  return <section aria-label="Reported in study groups" className="flex flex-col gap-3">
    <h2 className="text-lg font-bold">Reported in study groups</h2>
    <InlineError error={decide.error} />
    <ul className="flex flex-col gap-3">{reports.data.items.map((post) => <li key={post.id} className="flex flex-col gap-2 rounded-lg border border-line p-4">
      <p className="text-sm text-ink-muted">{post.name} in {post.group}, reported {post.reports} {post.reports === 1 ? "time" : "times"}</p>
      <p className="whitespace-pre-wrap">{post.body}</p>
      {post.material ? <p className="text-sm text-ink-muted">Shared lesson: {post.material}</p> : null}
      <div className="flex gap-2">
        <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: post.id, keep: true })}>Keep</Button>
        <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: post.id, keep: false })}>Remove</Button>
      </div>
    </li>)}</ul>
  </section>;
}
