import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { feedCheckRequest, readFeedVerdict } from "@/lib/feed-check";
import { askNotesAi, refuse } from "@/lib/my-materials-server";
import { getRequestSupabase } from "@/lib/supabase/request";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Checks the writer's own new post. Whatever goes wrong, the post keeps waiting for a person. */
export async function POST(request: Request) {
  const client = await getRequestSupabase(request);
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return refuse("Sign in to post.", 401);
  let postId: unknown;
  try { postId = ((await request.json()) as { postId?: unknown })?.postId; } catch { return refuse("Something went wrong. Please try again.", 400); }
  if (typeof postId !== "string" || !/^[0-9a-f-]{36}$/i.test(postId)) return refuse("Something went wrong. Please try again.", 400);

  const waiting = () => NextResponse.json({ status: "waiting" });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return waiting();
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const claim = await admin.rpc("claim_feed_check_v1", { p_post_id: postId, p_user_id: auth.user.id });
  if (claim.error || typeof claim.data !== "string") return waiting();
  try {
    const answer = readFeedVerdict(await askNotesAi(feedCheckRequest(claim.data), 12_000));
    if (answer.verdict === "unsure") return waiting();
    const reason = answer.verdict === "block" ? answer.reason : null;
    const done = await admin.rpc("finish_feed_check_v1", { p_post_id: postId, p_verdict: answer.verdict, p_reason: reason });
    if (done.error) return waiting();
    return NextResponse.json({ status: done.data as string, reason });
  } catch {
    return waiting();
  }
}
