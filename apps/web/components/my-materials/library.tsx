"use client";

import { FileText, Lock } from "lucide-react";
import Link from "next/link";
import { pluralize } from "@semms/core";
import type { MyMaterialList } from "@/lib/my-materials";
import { Button } from "@/components/ui/button";
import { CourseTile, FooterBar, Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState } from "@/components/ui/states";

function added(date: string) {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

export function MaterialLibrary({ list }: { list: MyMaterialList }) {
  const { items, saved_limit: limit, uploads_left: left } = list;
  const full = items.length >= limit;
  const add = <Button asChild><Link href="/study/materials/add">Add notes</Link></Button>;
  if (!items.length) return <Screen narrow>
    <EmptyState title="Study from your own notes" description="Add a handout, a Word file or photos of your notes. You get a short lesson, a quiz and answers from those notes. Only you can see them." action={left ? add : <p>All of today&apos;s places are taken. They open again tomorrow.</p>} />
  </Screen>;
  return <Screen narrow>
    <Group title="Your notes" action={<span className="row-value">{items.length} of {limit} saved</span>}>
      {items.map((item) => <Row key={item.id} href={`/study/materials/${item.id}`}
        lead={item.course_code ? <CourseTile code={item.course_code} /> : <IconLead icon={FileText} tone="blue" />}
        title={item.title} sub={`${pluralize(item.pages, "page")}, added ${added(item.created_at)}`}
        trail={item.best_score === null ? undefined : <RowValue>{item.best_score}/{item.question_count}</RowValue>} />)}
      <p className="group-note flex items-center gap-2 border-t border-line pt-3.5"><Lock size={16} aria-hidden /> Only you can see these.</p>
    </Group>
    <FooterBar>
      {full ? <p className="self-center text-ink-muted">You have {limit} saved. Delete one to add another.</p>
        : left ? add
        : <p className="self-center text-ink-muted">You can add more notes tomorrow.</p>}
    </FooterBar>
  </Screen>;
}
