import "server-only";
import { parseGeminiJsonText } from "@semms/core/ingestion";
import { NextResponse } from "next/server";
import { type AnySupabaseClient, parseRpcError } from "@semms/api";
import { type AiRequest, NOTES_MODEL } from "./my-materials-ai";

export class AiBusy extends Error {}

/** One question to Google's AI. The key must belong to a Google project without billing, so it can never cost money. */
export async function askNotesAi({ system, parts, schema, maxOutputTokens }: AiRequest, timeoutMs = 55_000): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiBusy("GEMINI_NOT_CONFIGURED");
  const { GoogleGenAI } = await import("@google/genai");
  try {
    const response = await new GoogleGenAI({ apiKey }).models.generateContent({
      model: NOTES_MODEL,
      contents: [{ role: "user", parts }],
      config: { systemInstruction: system, responseMimeType: "application/json", responseSchema: schema, maxOutputTokens, temperature: 0.1, abortSignal: AbortSignal.timeout(timeoutMs) },
    });
    return response.text ? parseGeminiJsonText(response.text) : null;
  } catch (error) {
    const status = (error as { status?: number }).status;
    // The notes themselves must never reach the logs.
    console.error("my-materials", status ?? (error instanceof Error ? error.name : "unknown"));
    if (status === 429 || status === 503) throw new AiBusy("Too many requests");
    return null;
  }
}

export const refuse = (message: string, status: number) => NextResponse.json({ error: message }, { status });
export function rpcReply(error: unknown, status: number) {
  const parsed = parseRpcError(error, status);
  return refuse(parsed.message, parsed.status ?? 400);
}
export const BUSY = "Too many students are using this right now. Please try again in a few minutes.";
export const giveBack = async (client: AnySupabaseClient, ticket: string) => { await client.rpc("fail_my_material_use_v1", { p_ticket: ticket }); };
