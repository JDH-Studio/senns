import type { MyAnswer, MyLesson } from "@/lib/my-materials";
import { answerRequest, checkAnswer, type Passage } from "@/lib/my-materials-ai";
import { AiBusy, askNotesAi, BUSY, giveBack, refuse, rpcReply } from "@/lib/my-materials-server";
import { getRequestSupabase } from "@/lib/supabase/request";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Answers from the student's own notes only. The database finds the parts; the AI never sees anyone else's. */
export async function POST(request: Request) {
  const client = await getRequestSupabase(request);
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return refuse("Sign in to ask about your notes.", 401);
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; } catch { return refuse("Something went wrong. Please try again.", 400); }
  const question = typeof body?.question === "string" ? body.question.trim().slice(0, 300) : "";
  const before = typeof body?.before === "string" ? body.before.trim().slice(0, 300) || null : null;
  if (question.length < 2 || typeof body?.id !== "string") return refuse("Type a question first.", 400);

  // "Why is that?" needs the words of the question before it to find the right part.
  const start = await client.rpc("start_my_material_question_v1", { p_id: body.id, p_question: before ? `${question} ${before}` : question });
  if (start.error) return rpcReply(start.error, start.status);
  const found = start.data as { ticket: string; title: string; key_points: MyLesson["key_points"]; passages: Passage[]; left: number };
  try {
    const answer = checkAnswer(await askNotesAi(answerRequest(found.title, question, before, found.key_points ?? [], found.passages)), found.passages, question);
    if (!answer) { await giveBack(client, found.ticket); return refuse("The answer didn't come through. Please ask again.", 502); }
    await client.rpc("finish_my_material_question_v1", { p_ticket: found.ticket });
    return NextResponse.json({ turn: { question, ...answer } satisfies MyAnswer, left: found.left });
  } catch (error) {
    await giveBack(client, found.ticket);
    return refuse(error instanceof AiBusy ? BUSY : "The answer didn't come through. Please ask again.", 503);
  }
}
