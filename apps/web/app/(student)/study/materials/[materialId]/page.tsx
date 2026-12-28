"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { qk } from "@semms/api";
import { MaterialAsk, MaterialLesson, MaterialQuiz, type MaterialTab } from "@/components/my-materials/material-view";
import "@/components/my-materials/my-materials.css";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import { ConfirmDialog } from "@/components/ui/dialog";
import { ErrorState, LoadingState } from "@/components/ui/states";
import type { MyAnswer } from "@/lib/my-materials";
import { myMaterials } from "@/lib/my-materials-api";

export default function MyMaterialPage() {
  const { materialId: id } = useParams<{ materialId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["my-material", id], queryFn: () => myMaterials.get(id) });
  const [tab, setTab] = useState<MaterialTab>("lesson");
  const [turns, setTurns] = useState<MyAnswer[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["my-materials"] }), qc.invalidateQueries({ queryKey: qk.mistakes() })]);
  const ask = useMutation({
    mutationFn: (question: string) => myMaterials.ask(id, question, turns.at(-1)?.question ?? null),
    onSuccess: ({ turn, left: rest }) => { setTurns((known) => [...known, turn]); setLeft(rest); },
    onError: () => void query.refetch().then(({ data }) => { if (data) setLeft(data.questions_left); }),
  });
  const remove = useMutation({ mutationFn: () => myMaterials.remove(id), onSuccess: async () => { await refresh(); qc.removeQueries({ queryKey: ["my-material", id] }); router.replace("/study/materials"); } });

  if (query.isPending) return <LoadingState label="Loading your notes" variant="lesson" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const material = query.data;
  const show = (next: MaterialTab) => { setTab(next); window.scrollTo(0, 0); };
  return <>
    <ScreenBar title={material.title} back="/study/materials" />
    <ScreenActions><button type="button" className="notification-button" aria-label="Delete these notes" onClick={() => setDeleting(true)}><Trash2 size={21} strokeWidth={1.9} aria-hidden /></button></ScreenActions>
    {tab === "lesson" ? <MaterialLesson material={material} onTab={show} />
      : tab === "quiz" ? <MaterialQuiz material={material} onTab={show} onFinish={(answers) => void myMaterials.finishQuiz(id, answers).then(refresh).catch(() => undefined)} />
        : <MaterialAsk material={material} turns={turns} left={left ?? material.questions_left} waiting={ask.isPending ? ask.variables : null} error={ask.error?.message} onAsk={(question) => ask.mutate(question)} onTab={show} />}
    <ConfirmDialog open={deleting} onOpenChange={setDeleting} title="Delete these notes?" description="The lesson, the quiz and the words from your notes will be deleted for good. This can't be undone." confirmLabel="Delete" destructive loading={remove.isPending} onConfirm={() => remove.mutate()} />
  </>;
}
