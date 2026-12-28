import { isApiError } from "@semms/api";
import { makeHunts } from "@semms/core";
import { COMMON_WORDS } from "@/lib/common-words";
import { getServerApi } from "@/lib/supabase/server";

/** Word hunts for one of the student's courses, made from its published lessons as they are now. */
export async function GET(request: Request) {
  const course = new URL(request.url).searchParams.get("course") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(course)) return new Response(null, { status: 400 });
  try {
    const lessons = await (await getServerApi()).getWordHuntLessons(course);
    return Response.json({ levels: makeHunts(course, lessons, COMMON_WORDS) }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    const code = isApiError(error) ? error.code : "";
    return Response.json({ code }, { status: code === "UNAUTHENTICATED" ? 401 : code === "NOT_ENROLLED" ? 403 : 503 });
  }
}
