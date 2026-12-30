import fs from "node:fs";
import { createRequire } from "node:module";
const katex = createRequire(new URL("../../apps/web/package.json", import.meta.url))("katex");
const { lessonBlockSchema } = await import("../../packages/core/src/ingestion/schemas.ts");
const { validateTeachingLessonBlocks } = await import("../../packages/core/src/ingestion/validate-lesson.ts");
const dir = process.argv[2] ?? ".";
const L = fs.existsSync(dir + "/lessons.json") ? JSON.parse(fs.readFileSync(dir + "/lessons.json", "utf8")) : [];
const E = JSON.parse(fs.readFileSync(dir + "/exam-questions.json", "utf8"));
const errs: string[] = [];
const tex = (s: string, where: string) => { try { katex.renderToString(s, { strict: "error", throwOnError: true }); } catch (e: any) { errs.push(where + " KaTeX: " + s + " -> " + e.message.slice(0, 80)); } if (s.includes("₦")) errs.push(where + " naira sign inside maths: " + s); };
const walk = (v: any, where: string, key = "") => {
  if (typeof v === "string") {
    if (key === "latex" || key === "calculation") return tex(v, where);
    for (const m of v.matchAll(/\\\(([\s\S]*?)\\\)/g)) tex(m[1], where);
    const rest = v.replace(/\\\(([\s\S]*?)\\\)/g, "");
    if (/\\[a-z]+|\^|_\{|[A-Za-z]_[A-Za-z0-9]|\$/.test(rest) && !["logical_key","id","youtube_id","type","source_reference","tag"].includes(key)) errs.push(where + " formula outside \\( \\): " + rest.slice(0, 80));
  } else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, where, Array.isArray(v) ? key : k);
};
for (const l of L) {
  l.blocks.forEach((b: any, i: number) => { const r = lessonBlockSchema.safeParse(b); if (!r.success) errs.push(l.title + " block " + i + " " + b.type + " schema: " + r.error.issues.map((x: any) => x.path.join(".") + " " + x.message).join("; ")); });
  for (const m of validateTeachingLessonBlocks(l.blocks, { courseCode: l.course_code })) errs.push(l.title + ": " + m);
  walk(l, l.title);
}
for (const q of E.questions) { walk(q, q.id); const t = JSON.stringify([q.prompt, q.options, q.option_explanations, q.solution]); if (/\b(textbook|notes|chapter|the passage)\b/i.test(t)) errs.push(q.id + " mentions textbook/notes/chapter/passage"); }
if (new Set(E.questions.map((q: any) => q.prompt)).size !== E.questions.length) errs.push("duplicate prompts");
console.log(errs.length + " problems"); console.log(errs.slice(0, 40).join("\n"));
