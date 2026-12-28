import { parseRpcError } from "@semms/api";
import { documentTitle, planLessons, type PlannedLesson } from "@/lib/folder-lessons/plan";
import { readFile, UnreadableFile } from "@/lib/folder-lessons/read-file";
import { getBrowserSupabase } from "@/lib/supabase/browser";

export type FolderList = {
  courses: { course_id: string; code: string; title: string; files: number; pages: number; lessons: number }[];
  room: { file_bytes: number; file_limit: number; database_bytes: number; database_limit: number };
};

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await getBrowserSupabase().rpc(name, args);
  if (error) throw parseRpcError(error, status);
  return data as T;
}

export const folderUploadsApi = {
  courses: () => rpc<{ items: { id: string; code: string; title: string }[] }>("get_material_ingestion_offerings_v1"),
  known: (sha256s: string[]) => rpc<{ items: { sha256: string; course_code: string }[] }>("admin_known_folder_files_v1", { p_sha256s: sha256s }),
  list: () => rpc<FolderList>("admin_list_folder_uploads_v1"),
};

/** The file's name says nothing and it has no title of its own, so a person has to name it. */
export class NameNeeded extends Error {}

export class UploadError extends Error {
  constructor(message: string, readonly fixed: boolean, readonly signedOut = false) { super(message); }
}

type Answer = { message?: string; fixed?: boolean; duplicate?: boolean; id?: string; uploads?: { path: string; url: string }[]; lessons?: number };

async function post(body: Record<string, unknown>, signal: AbortSignal): Promise<Answer> {
  const response = await fetch("/api/folder-upload", {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
  });
  const result = (await response.json().catch(() => ({}))) as Answer;
  if (!response.ok) throw new UploadError(result.message ?? "The upload failed.", result.fixed === true, response.status === 401 || response.status === 403);
  return result;
}

const PICTURES_AT_ONCE = 4;

async function inParallel<T>(items: readonly T[], work: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(PICTURES_AT_ONCE, items.length) }, async () => { while (next < items.length) await work(items[next++]!); }));
}

/** The database refuses text that looks like a web page's code, and cannot hold control characters. */
const safe = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/<(?=\s*(?:script|iframe|object|embed|style))/gi, "‹");

function toLesson(plan: PlannedLesson, paths: Map<string, string>, topic: string) {
  const words = plan.blocks.reduce((sum, block) => sum + (block.type === "paragraph" ? block.text : block.type === "list" ? block.items.join(" ") : "").split(/\s+/).length, 0);
  const pictures = plan.blocks.filter((block) => block.type === "image").length;
  const pages = plan.from === plan.to ? `page ${plan.from}` : `pages ${plan.from} to ${plan.to}`;
  return {
    title: safe(plan.title), objective: safe(`From “${topic}”, ${pages}.`), estimated_minutes: Math.max(1, Math.round(words / 180 + pictures * 1.5)),
    source_reference: `${safe(topic)}, ${pages}`,
    blocks: plan.blocks.map((block) => {
      if (block.type === "image" && "source" in block) { const { source, ...rest } = block; return { ...rest, alt: safe(rest.alt), path: paths.get(source)! }; }
      if (block.type === "list") return { ...block, items: block.items.map(safe) };
      return block.type === "paragraph" || block.type === "heading" ? { ...block, text: safe(block.text) } : block;
    }),
  };
}

export type FileStep = { step: "reading" | "sending" | "saving"; done: number; total: number };

/**
 * Reads one file on this computer, splits it into lessons and saves them as drafts.
 * A connection that drops only costs the piece that was being sent.
 */
export async function addFolderFile(
  input: { offeringId: string; file: File; sha256: string; topic: string; rights: string },
  onStep: (step: FileStep) => void, retry: <T>(work: () => Promise<T>) => Promise<T>, signal: AbortSignal,
): Promise<{ duplicate: boolean; lessons: number }> {
  const { offeringId, file, sha256, rights } = input;
  onStep({ step: "reading", done: 0, total: 1 });
  let source;
  try { source = await readFile(file, signal, (done, total) => onStep({ step: "reading", done, total })); } catch (error) {
    signal.throwIfAborted();
    throw new UploadError(error instanceof UnreadableFile ? error.message : "This file could not be read.", true);
  }
  try {
    const topic = input.topic.trim() || documentTitle(source.pages);
    if (!topic) throw new NameNeeded();
    const plans = planLessons(source.pages, topic);
    if (!plans.length) throw new UploadError("No text or pictures were found in this file.", true);
    const names = plans.map((plan) => [...new Set(plan.blocks.flatMap((block) => (block.type === "image" && "source" in block ? [block.source] : [])))]);
    const wanted = names.flat();
    // Pictures are made just before they are sent, so a long book never fills the memory. The first few give the size.
    const ready = new Map<string, Blob>();
    for (const name of wanted.slice(0, 3)) ready.set(name, await source.picture(name));
    const usual = ready.size ? [...ready.values()].reduce((sum, blob) => sum + blob.size, 0) / ready.size : 0;
    const begun = await retry(() => post({
      action: "begin", offeringId, sha256, filename: file.name, pages: Math.max(1, ...source.pages.map((page) => page.number)), topic, rights,
      pictures: names, pictureBytes: Math.round(usual * wanted.length),
    }, signal));
    if (begun.duplicate) return { duplicate: true, lessons: 0 };

    let sent = 0;
    onStep({ step: "sending", done: 0, total: wanted.length });
    await inParallel(begun.uploads!.map((upload, n) => ({ ...upload, name: wanted[n]! })), async ({ url, name }) => {
      signal.throwIfAborted();
      const picture = ready.get(name) ?? await source.picture(name);
      ready.delete(name);
      await retry(async () => {
        const response = await fetch(url, { method: "PUT", headers: { "Content-Type": "image/webp" }, body: picture, signal });
        if (!response.ok) throw new UploadError("Storage did not accept a picture.", false);
      });
      onStep({ step: "sending", done: ++sent, total: wanted.length });
    });

    onStep({ step: "saving", done: 0, total: 1 });
    let place = 0;
    const lessons = plans.map((plan, n) => toLesson(plan, new Map(names[n]!.map((name) => [name, begun.uploads![place++]!.path])), topic));
    const saved = await retry(() => post({ action: "finish", id: begun.id, lessons }, signal));
    return { duplicate: saved.duplicate === true, lessons: saved.lessons ?? 0 };
  } finally { await source.close(); }
}

export async function fileSha256(file: File): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
