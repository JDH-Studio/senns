"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useHomeSummary } from "@semms/api/react";
import { AddNotes, type AddStep } from "@/components/my-materials/add-notes";
import "@/components/my-materials/my-materials.css";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/list";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { useBeforeUnload } from "@/lib/hooks";
import { myMaterials } from "@/lib/my-materials-api";

export default function AddNotesPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["my-materials"], queryFn: myMaterials.list });
  const courses = useHomeSummary().data?.enrolled_courses ?? [];
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState<AddStep | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reading = useRef<AbortController | null>(null);
  useEffect(() => () => reading.current?.abort(), []);
  useBeforeUnload(step !== null);

  const choose = async (more: File[]) => {
    if (!more.length) return;
    const next = [...files, ...more];
    // The reader is only needed here, so it loads with the first file.
    const { fileProblem } = await import("@/lib/my-materials-read");
    const problem = fileProblem(next);
    setError(problem);
    if (problem) return;
    setFiles(next);
    if (!title) setTitle(next.length > 1 ? "Photos of my notes" : next[0]!.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120));
  };
  const start = async () => {
    const control = new AbortController();
    reading.current = control;
    setError(null);
    setStep({ at: "reading", done: 0, total: files.length });
    try {
      const { readNotes } = await import("@/lib/my-materials-read");
      const pages = await readNotes(files, control.signal, (done, total) => setStep({ at: "reading", done, total: files.length > 1 ? files.length : total }));
      control.signal.throwIfAborted();
      setStep({ at: "writing" });
      const { id } = await myMaterials.add({ title: title.trim(), offeringId: course || null, pages });
      await qc.invalidateQueries({ queryKey: ["my-materials"] });
      if (!control.signal.aborted) router.replace(`/study/materials/${id}`);
    } catch (cause) {
      if (control.signal.aborted) return;
      setStep(null);
      setError(cause instanceof Error && cause.message ? cause.message : "This file could not be read.");
      void list.refetch();
    }
  };

  if (list.isPending) return <LoadingState label="Loading" />;
  if (!step && list.data && (list.data.uploads_left < 1 || list.data.items.length >= list.data.saved_limit)) return <Screen narrow>
    <EmptyState title={list.data.uploads_left < 1 ? "That's all for today" : `You have ${list.data.saved_limit} saved`}
      description={list.data.uploads_left < 1 ? "You can add more notes tomorrow." : "Delete one set of notes to add another."}
      action={<Button asChild><Link href="/study/materials">Back to my materials</Link></Button>} />
  </Screen>;
  return <AddNotes files={files} title={title} courseId={course} agreed={agreed} step={step} error={error}
    courses={courses.map((item) => ({ id: item.offering_id, code: item.code, title: item.title }))}
    onFiles={(more) => void choose(more)} onRemove={(index) => { const rest = files.filter((_, n) => n !== index); setFiles(rest); setError(null); if (!rest.length) setTitle(""); }}
    onTitle={setTitle} onCourse={setCourse} onAgree={setAgreed} onStart={() => void start()} onCancel={() => { reading.current?.abort(); setStep(null); }} />;
}
