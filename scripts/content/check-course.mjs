import fs from "node:fs";
import path from "node:path";

const [dir, kind, publishedMcqText = "0", publishedWrittenText = "0"] = process.argv.slice(2);
if (!dir || !["new", "topup"].includes(kind)) { console.error("usage: node check-course.mjs <folder> <new|topup> [published-mcq] [published-written]"); process.exit(2); }
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
const errors = [];
let paper, lessons = [];
try { paper = read("exam-questions.json"); } catch (e) { console.error(`cannot read exam-questions.json: ${e.message}`); process.exit(1); }
if (!Array.isArray(paper.questions)) errors.push("exam-questions.json.questions must be an array");
const qs = Array.isArray(paper.questions) ? paper.questions : [];
const mcq = qs.filter(q => q.type === "mcq"), written = qs.filter(q => q.type === "written");
const publishedMcq = Number(publishedMcqText), publishedWritten = Number(publishedWrittenText);
if (kind === "new") {
  if (mcq.length !== 61) errors.push(`need exactly 61 MCQ; found ${mcq.length}`);
  if (written.length !== 6) errors.push(`need exactly 6 written; found ${written.length}`);
} else {
  if (mcq.length + publishedMcq !== 61) errors.push(`published plus added MCQ must equal 61; found ${publishedMcq}+${mcq.length}`);
  if (written.length + publishedWritten !== 6) errors.push(`published plus added written must equal 6; found ${publishedWritten}+${written.length}`);
  try {
    const existing = read("existing.json").questions;
    const existingIds = new Set(existing.map(q => q.id));
    if (qs.some(q => existingIds.has(q.id))) errors.push("top-up repeats a published question ID");
    const prompts = new Set(existing.map(q => q.prompt));
    if (qs.some(q => prompts.has(q.prompt))) errors.push("top-up repeats a published question prompt");
    for (const old of existing) {
      const same = qs.find(q => q.id === old.id);
      if (same && JSON.stringify(same) !== JSON.stringify(old)) errors.push(`published question changed: ${old.id}`);
    }
  } catch (e) { errors.push(`top-up existing question snapshot is missing or invalid: ${e.message}`); }
}
const duplicatePrompts = qs.map(q => q.prompt).filter((p, i, a) => a.indexOf(p) !== i);
if (duplicatePrompts.length) errors.push(`${duplicatePrompts.length} duplicate prompts`);
const spread = [0, 0, 0, 0];
for (const q of mcq) {
  if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4) errors.push(`${q.id}: needs four distinct options`);
  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) errors.push(`${q.id}: invalid correct index`); else spread[q.correct]++;
  const reasons = q.option_explanations || {};
  for (let i = 0; i < 4; i++) if (String(reasons[i] ?? reasons[String(i)] ?? "").trim().split(/\s+/).filter(Boolean).length < 4) errors.push(`${q.id}: option ${i} reason has fewer than four words`);
}
if (mcq.length && spread.some(n => n === 0)) errors.push(`correct answer keys must cover A–D; distribution ${spread.join(",")}`);
if (kind === "new") {
  try { lessons = read("lessons.json"); } catch (e) { errors.push(`cannot read lessons.json: ${e.message}`); }
  if (!Array.isArray(lessons) || lessons.length < 15 || lessons.length > 18) errors.push(`need 15–18 lessons; found ${lessons.length}`);
  if (Array.isArray(lessons)) {
    const texts = lessons.map(l => (l.blocks || []).filter(b => ["paragraph", "callout", "worked_example", "equation", "list"].includes(b.type)).map(b => JSON.stringify(b)).join(" "));
    const words = texts.map(t => (t.match(/\b[\p{L}\p{N}’'-]+\b/gu) || []).length).sort((a,b) => a-b);
    const median = words.length ? (words.length % 2 ? words[(words.length-1)/2] : (words[words.length/2-1] + words[words.length/2]) / 2) : 0;
    if (median < 270 || median > 320) errors.push(`median lesson teaching words must be 270–320; found ${median}`);
    for (const l of lessons) {
      if ((l.blocks || []).filter(b => b.type === "checkpoint").length !== 1) errors.push(`${l.title}: needs exactly one checkpoint`);
      if (!Array.isArray(l.flashcards) || l.flashcards.length !== 5) errors.push(`${l.title}: needs exactly five flashcards`);
      if (!(l.blocks || []).some(b => b.type === "worked_example" || (b.type === "callout" && b.tone === "example"))) errors.push(`${l.title}: missing example block`);
    }
    const videos = (() => { try { return read("videos.json"); } catch { return null; } })();
    if (!Array.isArray(videos) || videos.length !== lessons.length) errors.push("videos.json must have one entry per lesson");
    else for (const l of lessons) if (!videos.some(v => v.lesson_title === l.title && /^[\w-]{11}$/.test(v.youtube_id))) errors.push(`${l.title}: missing valid video entry`);
  }
}
console.log(`${errors.length} course-check problems`);
if (errors.length) { console.log(errors.slice(0, 60).join("\n")); process.exitCode = 1; }
