"use client";

import { useQuery } from "@tanstack/react-query";
import { Group, Row } from "@/components/ui/list";
import { groupKeys, groupsApi } from "@/lib/groups";

/** Shows on Home when a friend pressed Remind today and you have not studied yet. Says nothing otherwise. */
export function GroupReminders() {
  const reminders = useQuery({ queryKey: [...groupKeys.all, "reminders"], queryFn: groupsApi.reminders, retry: false });
  const items = reminders.data?.items ?? [];
  if (!items.length) return null;
  return <Group>
    {items.slice(0, 3).map((item) => <Row key={`${item.group_id}-${item.from}`} href={`/study/groups/${item.group_id}`} title={`${item.from} reminded you to study`} sub={item.group} />)}
  </Group>;
}
