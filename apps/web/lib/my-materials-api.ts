import { parseRpcError } from "@semms/api";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type { MyAnswer, MyMaterial, MyMaterialList, SentMaterial } from "./my-materials";

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error, status } = await getBrowserSupabase().rpc(name, args);
  if (error) throw parseRpcError(error, status);
  return data as T;
}
async function post<T>(path: string, body: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal })
    .catch((error) => { throw error instanceof Error && error.name === "AbortError" ? error : new Error("Check your connection and try again."); });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data;
}

export const myMaterials = {
  list: () => rpc<MyMaterialList>("list_my_materials_v1"),
  get: (id: string) => rpc<MyMaterial>("get_my_material_v1", { p_id: id }),
  remove: (id: string) => rpc<null>("delete_my_material_v1", { p_id: id }),
  finishQuiz: (id: string, answers: Record<number, number>) => rpc<{ score: number }>("finish_my_material_quiz_v1", { p_id: id, p_answers: answers }),
  add: (material: SentMaterial) => post<{ id: string }>("/api/my-materials", { ...material, agreed: true }),
  ask: (id: string, question: string, before: string | null) => post<{ turn: MyAnswer; left: number }>("/api/my-materials/ask", { id, question, before }),
};
