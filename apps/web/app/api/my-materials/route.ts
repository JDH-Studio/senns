import { MAX_LETTERS, MAX_PAGES, MAX_PICTURES, MAX_REQUEST, type SentPage } from "@/lib/my-materials";
import { checkLesson, lessonRequest } from "@/lib/my-materials-ai";
import { AiBusy, askNotesAi, BUSY, giveBack, refuse, rpcReply } from "@/lib/my-materials-server";
import { getRequestSupabase } from "@/lib/supabase/request";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 120;

function sentPages(value: unknown): SentPage[] | null {
  if (!Array.isArray(value) || !value.length || value.length > MAX_PAGES) return null;
  const pages: SentPage[] = [];
  for (const item of value as Record<string, unknown>[]) {
    const { page, text, picture } = item ?? {};
    if (!Number.isInteger(page) || (page as number) < 1 || (page as number) > MAX_PAGES || pages.some((known) => known.page === page)) return null;
    if (text !== undefined && typeof text !== "string") return null;
    if (picture !== undefined && (typeof picture !== "string" || !/^UklGR[A-Za-z0-9+/]+=*$/.test(picture))) return null;
    if (!text && !picture) return null;
    pages.push({ page: page as number, ...(text ? { text } : {}), ...(picture ? { picture } : {}) });
  }
  const letters = pages.reduce((sum, item) => sum + (item.text?.length ?? 0), 0);
  return letters > MAX_LETTERS || pages.filter((item) => item.picture).length > MAX_PICTURES ? null : pages;
}

/** Makes a lesson and a quiz from a student's own notes. Pictures of pages are passed on once and never saved. */
export async function POST(request: Request) {
  const client = await getRequestSupabase(request);
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return refuse("Sign in to add your notes.", 401);
  const raw = await request.text();
  if (raw.length > MAX_REQUEST + 200_000) return refuse("These notes are too big. Add fewer pages.", 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw) as Record<string, unknown>; } catch { return refuse("Something went wrong. Please try again.", 400); }
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 120) : "";
  const offering = typeof body?.offeringId === "string" ? body.offeringId : null;
  const pages = sentPages(body?.pages);
  if (!title || !pages || body.agreed !== true) return refuse("Check the name and the file, then try again.", 400);

  const start = await client.rpc("start_my_material_v1", { p_offering_id: offering });
  if (start.error) return rpcReply(start.error, start.status);
  const ticket = (start.data as { ticket: string }).ticket;
  const failed = async (message: string, status: number) => { await giveBack(client, ticket); return refuse(message, status); };
  try {
    let made: ReturnType<typeof checkLesson> = null;
    // A second try only when the first answer can't be used.
    for (let turn = 0; turn < 2 && !made; turn += 1) made = checkLesson(await askNotesAi(lessonRequest(title, pages)), pages);
    if (made === "unreadable") return await failed("We couldn't read these notes. Try a clearer photo or another file.", 422);
    if (!made) return await failed("The lesson couldn't be written this time. Please try again.", 502);
    const saved = await client.rpc("save_my_material_v1", {
      p_ticket: ticket, p_offering_id: offering, p_title: title, p_pages: pages.length, p_lesson: made.lesson, p_questions: made.questions, p_passages: made.passages,
    });
    if (saved.error) { await giveBack(client, ticket); return rpcReply(saved.error, saved.status); }
    return NextResponse.json({ id: (saved.data as { id: string }).id });
  } catch (error) {
    return failed(error instanceof AiBusy ? BUSY : "The lesson couldn't be written this time. Please try again.", 503);
  }
}
