"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderOpen } from "lucide-react";
import Link from "next/link";
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Progress } from "@/components/ui/misc";
import { SearchSelect } from "@/components/ui/search-select";
import { InlineError, LoadingState } from "@/components/ui/states";
import { groupByCourse, looksCaptured, type CourseGroup } from "@/lib/folder-match";
import { titleFromFileName } from "@/lib/folder-lessons/titles";
import { closeRecogniser } from "@/lib/folder-lessons/read-file";
import { addFolderFile, fileSha256, folderUploadsApi, NameNeeded, UploadError, type FileStep } from "@/lib/folder-uploads";

const ACCEPTED = /\.(pdf|docx|txt|jpe?g|png|webp)$/i;
/** The file stays on this computer, so only its memory sets the limit. */
const MAX_BYTES = 300 * 1024 * 1024;
const RIGHTS = "I have the right to publish these materials in Senns.";
const CAPTURE_RIGHTS = "Cubbes has agreed in writing that Senns may publish these materials.";
const LIST_KEY = ["semms", "admin", "folder-uploads"] as const;

type Choice = { offeringId: string; confirmed: boolean; changing: boolean };
type Skipped = { name: string; reason: string };
type Run = { phase: "checking" | "working" | "finished" | "stopped"; done: number; total: number; lessons: number; already: number; now: (FileStep & { name: string }) | null; failed: Skipped[]; unnamed: number };

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`);
const count = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;
const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const stop = () => { clearTimeout(timer); reject(new DOMException("Stopped", "AbortError")); };
  const timer = setTimeout(() => { signal.removeEventListener("abort", stop); resolve(); }, ms);
  if (signal.aborted) stop(); else signal.addEventListener("abort", stop, { once: true });
});

export function FolderUpload() {
  const queryClient = useQueryClient();
  const courses = useQuery({ queryKey: [...LIST_KEY, "courses"], queryFn: folderUploadsApi.courses, staleTime: 5 * 60_000 });
  const picker = useRef<HTMLInputElement>(null);
  const [groups, setGroups] = useState<CourseGroup<File>[]>([]);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  /** Topic names by file path. Empty means the file's own title is tried first. */
  const [names, setNames] = useState<Record<string, string>>({});
  const [unnamed, setUnnamed] = useState<ReadonlySet<string>>(new Set());
  const [ignored, setIgnored] = useState<Skipped[]>([]);
  const [captured, setCaptured] = useState(false);
  const [rights, setRights] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const stopper = useRef<AbortController | null>(null);
  const busy = run?.phase === "checking" || run?.phase === "working";

  // React has no typed attribute for choosing a folder.
  useEffect(() => { picker.current?.setAttribute("webkitdirectory", ""); }, [courses.data]);
  useEffect(() => () => stopper.current?.abort(), []);
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    // Keeps the computer from sleeping in the middle of a long upload, where the browser can do that.
    const awake = navigator.wakeLock?.request("screen").catch(() => null);
    return () => { window.removeEventListener("beforeunload", warn); void awake?.then((lock) => lock?.release()); };
  }, [busy]);

  const options = useMemo(() => (courses.data?.items ?? []).map((course) => ({ value: course.id, label: `${course.code}: ${course.title}` })), [courses.data]);
  const ready = groups.filter((group) => choices[group.key]?.offeringId && choices[group.key]?.confirmed);
  const toCheck = groups.filter((group) => choices[group.key]?.offeringId && !choices[group.key]?.confirmed).length;
  const readyFiles = ready.flatMap((group) => group.files.map((file) => ({ ...file, topic: (names[file.path] ?? "").trim(), offeringId: choices[group.key]!.offeringId })));

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const picked = [...(event.target.files ?? [])];
    event.target.value = "";
    if (!picked.length) return;
    const left: Skipped[] = [];
    const usable = picked.filter((file) => {
      if (file.name.startsWith(".") || file.name.startsWith("~$") || /^(thumbs\.db|desktop\.ini)$/i.test(file.name)) return false;
      const reason = /\.(pptx?|doc)$/i.test(file.name) ? "Save it as a PDF first, then use the PDF." : !ACCEPTED.test(file.name) ? "This type of file can't be used." : file.size > MAX_BYTES ? "Larger than 300 MB. Split it into smaller files." : file.size === 0 ? "The file is empty." : file.name.length > 240 ? "The file name is too long." : null;
      if (reason) left.push({ name: titleFromFileName(file.name) || file.name, reason });
      return !reason;
    });
    const found = groupByCourse(usable.map((file) => ({ file, name: file.name, path: file.webkitRelativePath || file.name, bytes: file.size })), courses.data?.items ?? []);
    setGroups(found);
    setChoices(Object.fromEntries(found.map((group) => [group.key, { offeringId: group.match.course?.id ?? "", confirmed: group.match.confidence === "sure", changing: false }])));
    setNames(Object.fromEntries(found.flatMap((group) => group.files.map((file) => [file.path, file.topic]))));
    setUnnamed(new Set());
    setIgnored(left);
    setCaptured(looksCaptured(picked.map((file) => file.webkitRelativePath)));
    setRights(false);
    setRun(null);
  }
  const change = (key: string, next: Partial<Choice>) => setChoices((all) => ({ ...all, [key]: { ...all[key]!, ...next } }));

  async function upload() {
    const control = new AbortController();
    const { signal } = control;
    stopper.current = control;
    const statement = captured ? `${RIGHTS} ${CAPTURE_RIGHTS}` : RIGHTS;
    const state: Run = { phase: "checking", done: 0, total: readyFiles.length, lessons: 0, already: 0, now: null, failed: [], unnamed: 0 };
    const show = () => setRun({ ...state, failed: [...state.failed] });
    show();
    try {
      // The files' own contents decide what is already in Senns, so nothing is sent twice after a stop.
      const codes = new Map(courses.data!.items.map((course) => [course.id, course.code]));
      const hashed: { item: (typeof readyFiles)[number]; sha256: string }[] = [];
      const seen = new Set<string>();
      for (const item of readyFiles) {
        signal.throwIfAborted();
        const sha256 = await fileSha256(item.file).catch(() => null);
        if (!sha256) state.failed.push({ name: item.topic || item.name, reason: "This file could not be opened." });
        else if (seen.has(item.offeringId + sha256)) state.already += 1;
        else { seen.add(item.offeringId + sha256); hashed.push({ item, sha256 }); }
        state.done += 1;
        show();
      }
      const known = new Set<string>();
      for (let n = 0; n < hashed.length; n += 1000) {
        for (const item of (await folderUploadsApi.known(hashed.slice(n, n + 1000).map((file) => file.sha256))).items) known.add(item.course_code + item.sha256);
      }
      const queue = hashed.filter(({ item, sha256 }) => !known.has(codes.get(item.offeringId)! + sha256));
      state.already += hashed.length - queue.length;
      Object.assign(state, { phase: "working", done: 0, total: queue.length });
      show();

      const retry = async <T,>(work: () => Promise<T>): Promise<T> => {
        for (let attempt = 1; ; attempt += 1) {
          while (!navigator.onLine) await wait(3000, signal);
          try { return await work(); } catch (error) {
            signal.throwIfAborted();
            if ((error instanceof UploadError && (error.fixed || error.signedOut)) || attempt >= 4) throw error;
            await wait(attempt * 4000, signal);
          }
        }
      };
      // One file at a time keeps the topics in the order of the file names and the computer usable.
      for (const { item, sha256 } of queue) {
        signal.throwIfAborted();
        try {
          const result = await addFolderFile({ offeringId: item.offeringId, file: item.file, sha256, topic: item.topic, rights: statement },
            (step) => { state.now = { ...step, name: item.topic || "Unnamed file" }; show(); }, retry, signal);
          if (result.duplicate) state.already += 1;
          state.lessons += result.lessons;
        } catch (error) {
          signal.throwIfAborted();
          if (error instanceof UploadError && error.signedOut) throw error;
          if (error instanceof NameNeeded) { state.unnamed += 1; setUnnamed((all) => new Set(all).add(item.path)); }
          else state.failed.push({ name: item.topic || item.name, reason: error instanceof UploadError ? error.message : "The connection dropped." });
        }
        state.done += 1;
        state.now = null;
        show();
        void queryClient.invalidateQueries({ queryKey: LIST_KEY, exact: true });
      }
      state.phase = signal.aborted ? "stopped" : "finished";
    } catch (error) {
      state.phase = "stopped";
      if (!signal.aborted) state.failed.push({ name: "Upload stopped", reason: error instanceof Error ? error.message : "Please try again." });
    } finally { void closeRecogniser(); }
    state.now = null;
    show();
    void queryClient.invalidateQueries({ queryKey: LIST_KEY, exact: true });
  }

  if (courses.isPending) return <LoadingState label="Loading courses…" />;
  if (courses.isError) return <InlineError error={courses.error} />;

  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <section className="flex flex-col gap-4" aria-labelledby="folder-choose">
        <div>
          <h2 id="folder-choose" className="text-lg font-bold">1. Choose a folder</h2>
          <p className="mt-1 text-sm text-ink-muted">Give each course its own folder, named with the code and title, such as “CHM 101 General Chemistry I”. You can choose one course folder, or a folder that holds many of them. PDF, Word, text and picture files work.</p>
          <p className="mt-1 text-sm text-ink-muted">This computer reads the files itself. No AI is used and nothing is charged.</p>
        </div>
        <input ref={picker} id="folder-picker" type="file" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={choose} />
        <Button className="self-start" variant={groups.length ? "outline" : "primary"} disabled={busy} onClick={() => picker.current?.click()}>
          <FolderOpen aria-hidden /> {groups.length ? "Choose another folder" : "Choose a folder"}
        </Button>
        {ignored.length ? <FileProblems title={`${count(ignored.length, "file")} left out`} items={ignored} /> : null}
      </section>

      {groups.length ? (
        <section className="flex flex-col gap-4" aria-labelledby="folder-check">
          <div>
            <h2 id="folder-check" className="text-lg font-bold">2. Check the courses</h2>
            <p className="mt-1 text-sm text-ink-muted">Each file becomes a new topic of draft lessons in its course. Students see the topic names, so check them here. Folders without a course are not uploaded.</p>
          </div>
          <ul className="divide-y divide-line rounded-control border border-line bg-surface-card">
            {groups.map((group, n) => {
              const choice = choices[group.key]!;
              const course = courses.data.items.find((item) => item.id === choice.offeringId);
              return (
                <li key={group.key} className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold break-words">{group.label}</p>
                      <p className="text-sm text-ink-muted">{count(group.files.length, "file")}, {size(group.files.reduce((sum, file) => sum + file.bytes, 0))}</p>
                    </div>
                    {choice.offeringId && choice.confirmed ? <Badge tone="success">Ready</Badge> : choice.offeringId ? <Badge tone="warning">Please check</Badge> : <Badge>No course</Badge>}
                  </div>
                  {course && !choice.changing ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                      <p className="min-w-0 basis-full sm:basis-auto">Goes to <strong>{course.code}: {course.title}</strong></p>
                      {!choice.confirmed ? <p className="basis-full text-ink-muted">{group.match.reason}</p> : null}
                      {!choice.confirmed ? <Button size="sm" variant="secondary" disabled={busy} onClick={() => change(group.key, { confirmed: true })}>Yes, this is the course</Button> : null}
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => change(group.key, { changing: true, confirmed: false })}>Change</Button>
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => change(group.key, { offeringId: "", confirmed: false })}>Leave out</Button>
                    </div>
                  ) : (
                    <div className="flex max-w-xl flex-col gap-1.5">
                      <label htmlFor={`folder-course-${n}`} className="text-sm text-ink-muted">{choice.changing ? "Choose the right course." : `${group.match.confidence === "sure" ? "Left out." : group.match.reason} Choose a course to include this folder.`}</label>
                      <SearchSelect id={`folder-course-${n}`} options={options} value={choice.changing ? "" : choice.offeringId} disabled={busy} placeholder="Type a course code or title"
                        onChange={(value) => { if (value) change(group.key, { offeringId: value, confirmed: true, changing: false }); }} />
                    </div>
                  )}
                  {choice.offeringId ? (
                    <TopicNames id={`folder-names-${n}`} files={group.files} names={names} unnamed={unnamed} disabled={busy}
                      onChange={(path, name) => setNames((all) => ({ ...all, [path]: name }))} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {groups.length ? (
        <section className="flex flex-col gap-4" aria-labelledby="folder-send">
          <h2 id="folder-send" className="text-lg font-bold">3. Upload</h2>
          {captured ? <Alert tone="warning" title="These look like files captured from Cubbes">They can only go into Senns once Cubbes has agreed in writing. Until then, please don’t upload them.</Alert> : null}
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={rights} disabled={busy} onChange={(event) => setRights(event.target.checked)} />
            <span>{RIGHTS}{captured ? ` ${CAPTURE_RIGHTS}` : ""} My name is saved with this answer.</span>
          </label>
          {toCheck ? <p className="text-sm text-ink-muted">{count(toCheck, "folder")} still to check above. Unchecked folders are not uploaded.</p> : null}
          <div className="flex flex-wrap gap-3">
            {busy ? <Button variant="outline" onClick={() => stopper.current?.abort()}>Stop</Button>
              : <Button disabled={!rights || !readyFiles.length} onClick={() => void upload()}>{run?.phase === "stopped" ? "Carry on" : `Upload ${count(readyFiles.length, "file")}`}</Button>}
          </div>
          {run ? <RunStatus run={run} /> : null}
        </section>
      ) : null}

      <FolderLessons />
    </div>
  );
}

/** Students see these names, so the uploader can correct them before anything is made. */
function TopicNames({ id, files, names, unnamed, disabled, onChange }: {
  id: string; files: CourseGroup<File>["files"]; names: Record<string, string>; unnamed: ReadonlySet<string>; disabled: boolean; onChange: (path: string, name: string) => void;
}) {
  const waiting = files.filter((file) => unnamed.has(file.path) && !names[file.path]?.trim()).length;
  return (
    <details className="text-sm" open={waiting > 0 || undefined}>
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">{waiting ? `${count(waiting, "topic")} still need${waiting === 1 ? "s" : ""} a name` : `Check ${count(files.length, "topic name")}`}</summary>
      <ol className="flex flex-col gap-3">
        {files.map((file, n) => {
          const name = names[file.path] ?? "";
          const missing = unnamed.has(file.path) && !name.trim();
          return (
            <li key={file.path} className="flex flex-col gap-1">
              <Input id={`${id}-${n}`} aria-label={`Name of topic ${n + 1}`} value={name} maxLength={200} disabled={disabled} aria-invalid={missing || undefined}
                placeholder={missing ? "Type a name for this topic" : "The title inside the file will be used"} onChange={(event) => onChange(file.path, event.target.value)} />
              {/* Only a file without a name of its own is shown by its file name, so the person knows which one it is. */}
              {file.topic ? null : <p className={missing ? "break-words text-danger" : "break-words text-ink-muted"}>{missing ? "No title was found in this file" : "This file has no clear name"}: {file.name}</p>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

function FileProblems({ title, items }: { title: string; items: Skipped[] }) {
  return (
    <details className="text-sm">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">{title}</summary>
      <ul className="flex flex-col gap-2">{items.map((item, n) => <li key={n} className="break-words"><span className="font-medium">{item.name}</span><br /><span className="text-ink-muted">{item.reason}</span></li>)}</ul>
    </details>
  );
}

const STEP = { reading: "Reading page", sending: "Sending picture", saving: "Saving the lessons" } as const;

function RunStatus({ run }: { run: Run }) {
  const added = Math.max(0, run.done - run.unnamed - run.failed.filter((item) => item.name !== "Upload stopped").length);
  const already = run.already ? ` ${count(run.already, "file")} already in Senns, so not added again.` : "";
  const part = run.now ? (run.now.step === "reading" ? 0.7 * (run.now.done / run.now.total) : run.now.step === "sending" ? 0.7 + 0.25 * (run.now.done / Math.max(1, run.now.total)) : 0.95) : 0;
  return (
    <div className="flex flex-col gap-3">
      {run.phase === "checking" ? (
        <><Progress label="Checking files" value={run.total ? (run.done / run.total) * 100 : 0} />
          <p className="text-sm">Checking which files are already in Senns: {run.done} of {run.total}</p></>
      ) : run.phase === "working" ? (
        <><Progress label="Adding files" value={run.total ? ((run.done + part) / run.total) * 100 : 100} />
          <p className="text-sm">{run.done} of {count(run.total, "file")} finished, {count(run.lessons, "lesson")} made.{already} Keep this page open.</p>
          {run.now ? <p className="text-sm break-words text-ink-muted">{run.now.name}: {STEP[run.now.step]}{run.now.step === "saving" ? "" : ` ${Math.min(run.now.done + 1, run.now.total)} of ${run.now.total}`}</p> : null}</>
      ) : run.phase === "finished" ? (
        <Alert tone={run.failed.length || run.unnamed ? "warning" : "success"} title={run.failed.length || run.unnamed ? "Finished, with some files left" : "All files are in Senns"} role="status">{run.total ? `${count(added, "file")} added as ${count(run.lessons, "draft lesson")}.` : ""}{already}{run.unnamed ? ` ${count(run.unnamed, "file")} still need${run.unnamed === 1 ? "s" : ""} a name above. Type it, then upload again.` : ""} Students see nothing until the drafts are approved.</Alert>
      ) : (
        <Alert tone="info" title="Upload stopped" role="status">Finished files are kept. Press Carry on, or come back later and choose the same folder again. Only the missing files are added.</Alert>
      )}
      {run.failed.length ? <FileProblems title={count(run.failed.length, "problem")} items={run.failed} /> : null}
    </div>
  );
}

function FolderLessons() {
  const list = useQuery({ queryKey: LIST_KEY, queryFn: folderUploadsApi.list });
  if (list.isPending) return null;
  if (list.isError) return <InlineError error={list.error} />;
  if (!list.data.courses.length) return null;
  const { room } = list.data;
  const share = (used: number, limit: number) => Math.min(100, Math.round((used / limit) * 100));

  return (
    <section className="flex flex-col gap-4" aria-labelledby="folder-lessons">
      <div>
        <h2 id="folder-lessons" className="text-lg font-bold">Lessons made from folders</h2>
        <p className="mt-1 text-sm text-ink-muted">New lessons are drafts. Students see them after you approve them.</p>
        <p className="mt-1 text-sm text-ink-muted">Free space used: {share(room.file_bytes, room.file_limit)}% of picture storage and {share(room.database_bytes, room.database_limit)}% of the database. Uploads stop before either is full, so nothing is charged.</p>
      </div>
      <ul className="divide-y divide-line rounded-control border border-line bg-surface-card">
        {list.data.courses.map((course) => (
          <li key={course.course_id} className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div className="min-w-0">
              <p className="font-semibold break-words">{course.code}: {course.title}</p>
              <p className="text-sm text-ink-muted">{count(course.files, "file")}, {count(course.pages, "page")}, {count(course.lessons, "lesson")}</p>
            </div>
            <Button size="sm" variant="ghost" asChild><Link href={`/admin/review?status=draft&course=${course.course_id}`}>Review the drafts</Link></Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
