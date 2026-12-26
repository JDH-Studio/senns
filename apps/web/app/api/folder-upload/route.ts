import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { parseRpcError } from "@semms/api";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getR2Storage } from "@/lib/r2-storage";
import { allowRequestWrite, getRequestSupabase } from "@/lib/supabase/request";

export const runtime = "nodejs";
export const maxDuration = 120;
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" };
/** `fixed` tells the page that trying the same file again cannot help. */
const fail = (message: string, status: number, fixed = false) => NextResponse.json({ message, fixed }, { status, headers });
/** Large files on a slow connection need a long time. */
const UPLOAD_SECONDS = 3 * 60 * 60;
const MAX_PICTURE_BYTES = 5 * 1024 * 1024;

const pictureName = z.string().regex(/^[a-z0-9-]{1,60}$/);
const inputSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("begin"), offeringId: z.uuid(), sha256: z.string().regex(/^[a-f0-9]{64}$/), filename: z.string().trim().min(1).max(240),
    pages: z.number().int().min(1).max(5000), topic: z.string().trim().min(1).max(200), rights: z.string().trim().min(10).max(500),
    pictures: z.array(z.array(pictureName).max(400)).min(1).max(300), pictureBytes: z.number().int().min(0),
  }),
  z.object({
    action: z.literal("finish"), id: z.uuid(),
    lessons: z.array(z.object({
      title: z.string().trim().min(1).max(200), objective: z.string().trim().min(1).max(1000), estimated_minutes: z.number().int().min(1).max(600),
      source_reference: z.string().trim().min(1).max(500), blocks: z.array(z.looseObject({ type: z.string() })).min(1).max(2000),
    })).min(1).max(300),
  }),
]);

const keyOf = (path: string) => `lesson-assets/${path}`;

/** Does the work a few at a time, so a long file does not open hundreds of connections at once. */
async function each<T, R>(items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let n = 0; n < items.length; n += 25) results.push(...await Promise.all(items.slice(n, n + 25).map(work)));
  return results;
}

/** Administrators only. The browser has already read the file; pictures go straight to private storage. */
export async function POST(request: NextRequest) {
  if (!allowRequestWrite(request)) return fail("Request origin is not allowed.", 403);
  try {
    const client = await getRequestSupabase(request);
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return fail("Sign in again to carry on.", 401);
    if (process.env.LESSON_ASSET_STORAGE !== "r2") return fail("Picture storage is not set up on this server.", 503, true);
    const parsed = inputSchema.safeParse(await request.json());
    if (!parsed.success) return fail("This file could not be turned into lessons.", 400, true);
    const input = parsed.data;
    const { client: storage, bucket } = getR2Storage(true);

    if (input.action === "begin") {
      const { data, error, status } = await client.rpc("admin_begin_folder_file_v1", {
        p_offering_id: input.offeringId, p_sha256: input.sha256, p_filename: input.filename, p_pages: input.pages, p_topic_title: input.topic,
        p_rights_statement: input.rights, p_lessons: input.pictures.length, p_picture_bytes: input.pictureBytes,
      });
      if (error) return refused(error, status);
      if (data.duplicate) return NextResponse.json({ duplicate: true }, { headers });
      const wanted = input.pictures.flatMap((names, n) => names.map((name) => `${data.course_id}/${data.lesson_ids[n]}/${name}.webp`));
      const uploads = await each(wanted, async (path) => ({
        path,
        url: await getSignedUrl(storage, new PutObjectCommand({ Bucket: bucket, Key: keyOf(path), ContentType: "image/webp" }), { expiresIn: UPLOAD_SECONDS, signableHeaders: new Set(["content-type"]) }),
      }));
      return NextResponse.json({ duplicate: false, id: data.id, uploads }, { headers });
    }

    const access = await client.rpc("admin_user_creation_access_v1");
    if (access.error || access.data?.actor_id !== auth.user.id) return fail("Administrator access required.", 403);
    // Only pictures that really arrived may be named by a lesson.
    const paths = input.lessons.flatMap((lesson) => lesson.blocks.flatMap((block) => (block.type === "image" ? [String(block.path)] : [])));
    const sizes = await each(paths, async (path) => {
      const head = await storage.send(new HeadObjectCommand({ Bucket: bucket, Key: keyOf(path) })).catch(() => null);
      return head?.ContentType === "image/webp" && head.ContentLength && head.ContentLength <= MAX_PICTURE_BYTES ? head.ContentLength : null;
    });
    if (sizes.includes(null)) return fail("Some pictures did not arrive. Please try again.", 409);
    const { data, error, status } = await client.rpc("admin_finish_folder_file_v1", {
      p_id: input.id, p_lessons: input.lessons, p_picture_bytes: sizes.reduce<number>((sum, size) => sum + (size ?? 0), 0),
    });
    if (error) return refused(error, status);
    return NextResponse.json({ duplicate: data.duplicate, lessons: data.lessons }, { status: 201, headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    if (reason === "INVALID_BEARER_TOKEN") return fail("Sign in again to carry on.", 401);
    if (reason === "R2_NOT_CONFIGURED") return fail("Picture storage is not set up on this server.", 503, true);
    return fail("The upload failed. Please try again.", 503);
  }
}

function refused(error: Parameters<typeof parseRpcError>[0], status: number) {
  const { code, message } = parseRpcError(error, status);
  if (code === "FORBIDDEN") return fail("Administrator access required.", 403);
  return ["NOT_FOUND", "VALIDATION_FAILED"].includes(code) ? fail(message, 422, true) : fail("The file could not be saved. Please try again.", 503);
}
