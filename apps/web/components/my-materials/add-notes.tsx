"use client";

import { Check, EyeOff, FileText, FileUp, Loader2, Trash2, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CenterStage, FooterBar, Group, IconLead, Row, Screen } from "@/components/ui/list";

export type AddStep = { at: "reading"; done: number; total: number } | { at: "writing" };
export type AddCourse = { id: string; code: string; title: string };

export function AddNotes({ files, title, courseId, courses, agreed, step, error, onFiles, onRemove, onTitle, onCourse, onAgree, onStart, onCancel }: {
  files: File[]; title: string; courseId: string; courses: AddCourse[]; agreed: boolean; step: AddStep | null; error?: ReactNode;
  onFiles: (files: File[]) => void; onRemove: (index: number) => void; onTitle: (value: string) => void; onCourse: (value: string) => void;
  onAgree: (value: boolean) => void; onStart: () => void; onCancel: () => void;
}) {
  const [over, setOver] = useState(false);
  if (step) return <Screen narrow>
    <CenterStage>
      <h2>{step.at === "reading" ? "Reading your notes" : "Writing your lesson"}</h2>
      <p>{step.at === "reading" ? "This happens on your own device." : "This takes about a minute. Keep this page open."}</p>
      <ol className="notes-steps" aria-live="polite">
        <Step state={step.at === "reading" ? "now" : "done"} note={step.at === "reading" ? `${step.done} of ${step.total}` : undefined}>Read the pages</Step>
        <Step state={step.at === "writing" ? "now" : "next"}>Write the lesson and quiz</Step>
      </ol>
      {step.at === "reading" ? <Button variant="outline" className="mt-6" onClick={onCancel}>Cancel</Button> : null}
    </CenterStage>
  </Screen>;

  return <Screen narrow>
    <Group title="Your file">
      {files.length ? files.map((file, index) => <Row key={`${file.name}-${index}`} lead={<IconLead icon={FileText} tone="blue" />} title={file.name} sub={size(file.size)}
        trail={<button type="button" className="screen-back" onClick={() => onRemove(index)} aria-label={`Remove ${file.name}`}><X size={20} aria-hidden /></button>} />)
        : <label className="notes-pick" data-over={over || undefined}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(event) => { event.preventDefault(); setOver(false); onFiles([...event.dataTransfer.files]); }}>
          <input type="file" className="sr-only" multiple accept=".pdf,.docx,.txt,image/jpeg,image/png,image/webp" onChange={(event) => { onFiles([...(event.target.files ?? [])]); event.target.value = ""; }} />
          <FileUp size={30} strokeWidth={1.7} aria-hidden />
          <b>Choose a file or photos</b>
          <span>One PDF or Word file, or up to 12 photos. 40 pages at most.</span>
        </label>}
    </Group>
    {files.length ? <Group padded>
      <div className="notes-form">
        <div className="grid gap-1.5"><label htmlFor="notes-title" className="font-semibold">Name</label>
          <Input id="notes-title" maxLength={120} value={title} onChange={(event) => onTitle(event.target.value)} /></div>
        <div className="grid gap-1.5"><label htmlFor="notes-course" className="font-semibold">Course</label>
          <select id="notes-course" className="min-h-11 w-full rounded-control border border-line-strong bg-surface-card px-3" value={courseId} onChange={(event) => onCourse(event.target.value)}>
            <option value="">Not for one of my courses</option>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.code}, {course.title}</option>)}
          </select></div>
      </div>
    </Group> : null}
    <Group title="Before you add it" padded>
      <p className="notes-rule"><EyeOff size={20} aria-hidden /><span>Don&apos;t add anything private: ID cards, results, medical or bank papers, or other people&apos;s details.</span></p>
      <p className="notes-rule"><FileText size={20} aria-hidden /><span>Google&apos;s AI, Gemini, reads the words and pictures in your notes to write the lesson. We use its free service, so Google may keep them, have people review them and use them to improve its products.</span></p>
      <p className="notes-rule"><Trash2 size={20} aria-hidden /><span>Senns doesn&apos;t keep your file. It keeps the words from it, for you only, until you delete them.</span></p>
      <label className="notes-agree"><input type="checkbox" className="check-box" checked={agreed} onChange={(event) => onAgree(event.target.checked)} /><span>I understand, and these notes are mine to use for studying.</span></label>
    </Group>
    {error ? <p role="alert" className="screen-pad text-danger">{error}</p> : null}
    <FooterBar><Button onClick={onStart} disabled={!files.length || !title.trim() || !agreed}>Make my lesson</Button></FooterBar>
  </Screen>;
}

function Step({ state, note, children }: { state: "done" | "now" | "next"; note?: string; children: ReactNode }) {
  return <li data-state={state}>
    <span className="step-mark" data-state={state === "done" ? "completed" : undefined} aria-hidden>{state === "done" ? <Check size={15} strokeWidth={3} /> : state === "now" ? <Loader2 size={15} className="animate-spin" /> : null}</span>
    {children}{note ? <span className="notes-count">{note}</span> : null}
  </li>;
}

function size(bytes: number) {
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}
