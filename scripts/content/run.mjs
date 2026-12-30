// Unattended content queue. Run only from run.ps1 or from the repository root.
// External work is deliberately performed by this runner, never by Codex review.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const work = path.resolve(repo, "../Senns-codex-work");
const content = path.join(repo, "supabase/content");
const library = path.join(repo, "apps/web/components/lesson/curated-video-library.ts");
const validator = path.join(here, "validate.mts");
const checks = path.join(here, "check-course.mjs");
const explanationCheck = path.join(here, "check-explanations.mjs");
const handover = path.join(here, "HANDOVER.md");
const tsx = path.join(repo, "packages/core/node_modules/tsx/dist/cli.mjs");
const schemas = path.join(repo, "packages/core/src/ingestion/schemas.ts");
const tsc = path.join(path.dirname(createRequire(path.join(repo, "apps/web/package.json")).resolve("typescript/package.json")), "bin/tsc");
const codex = process.env.CODEX_BIN || path.join(process.env.LOCALAPPDATA || "", "Programs/OpenAI/Codex/bin/codex.exe");
const model = process.env.CODEX_MODEL || "gpt-6-luna";
const lockPath = path.join(work, "runner.lock");
const once = process.argv.some(arg => ["--once", "-once"].includes(arg.toLowerCase()));
const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const slug = code => code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const log = message => {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  fs.appendFileSync(path.join(work, "STATUS.md"), line + "\n");
};
const courseLog = message => {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  fs.appendFileSync(path.join(here, "LOG.md"), line + "\n");
  fs.appendFileSync(path.join(work, "STATUS.md"), line + "\n");
};
function parseCsv(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const headers = rows.shift().map(x => x.trim());
  return rows.map(a => Object.fromEntries(headers.map((h, i) => [h, a[i] ?? ""])));
}
function csvCell(s) { return /[,"\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }
function saveSchedule(rows) {
  rows.forEach(r => { r.state = String(r.state || "").replace(/\s*[\r\n]+\s*/g, " "); });
  const headers = ["code", "title", "students", "lessons", "questions", "state"];
  fs.writeFileSync(path.join(here, "schedule.csv"), [headers.join(","), ...rows.map(r => headers.map(h => csvCell(String(r[h] ?? ""))).join(","))].join("\n") + "\n");
}
function exec(bin, args, opts = {}) {
  if (bin.endsWith(".js")) { args = [bin, ...args]; bin = process.execPath; }
  return spawnSync(bin, args, { cwd: opts.cwd || repo, encoding: "utf8", maxBuffer: 1 << 27, timeout: opts.timeout || 60 * 60 * 1000, input: opts.input });
}
function resolveExe(name) {
  const r = exec("where.exe", [name], { timeout: 10000 });
  if (r.status !== 0) throw new Error(`could not resolve ${name}: ${(r.stderr || r.stdout || "not found").trim()}`);
  const found = (r.stdout || "").split(/\r?\n/).map(s => s.trim()).find(s => /\.exe$/i.test(s) && fs.existsSync(s));
  if (!found) throw new Error(`could not find a real .exe for ${name}`);
  return found;
}
// npm installs supabase as a shell shim, so run its script with node.
const supabaseBin = path.join(process.env.APPDATA, "npm/node_modules/supabase/dist/supabase.js");
const gitBin = resolveExe("git");
const pythonBin = resolveExe("python");
if (exec(resolveExe("node"), ["--version"], { timeout: 10000 }).status !== 0) throw new Error("node executable check failed");
function codexAsk(dir, prompt) {
  const outFile = path.join(dir, "codex-last.txt");
  const r = exec(codex, ["exec", "--skip-git-repo-check", "-m", model, "-c", 'model_reasoning_effort="high"', "-s", "workspace-write", "-c", 'web_search="live"', "-o", outFile, "-"], { cwd: dir, input: prompt });
  fs.appendFileSync(path.join(dir, "codex-run.log"), `${r.stdout || ""}\n${r.stderr || ""}\n`);
  const tail = `${r.stdout || ""}\n${r.stderr || ""}`.slice(-6000);
  if (r.status !== 0 && /usage limit|rate.?limit|429|quota|too many requests/i.test(r.stderr || "")) throw Object.assign(new Error("ChatGPT usage limit"), { usage: true });
  if (r.status !== 0) throw new Error(`codex exec exited ${r.status}: ${tail.slice(-1200)}`);
}
function getPublished(c) {
  const code = c.code.toUpperCase();
  const escaped = code.replaceAll("'", "''");
  const sql = `select coalesce((select v.document->'questions' from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where v.document->>'courseCode'='${escaped}' limit 1),'[]'::jsonb) as questions, coalesce((select jsonb_agg(v.title) from public.lessons l join public.courses c on c.id=l.course_id join public.lesson_versions v on v.lesson_id=l.id and v.status='published' where c.code='${escaped}'),'[]'::jsonb) as lesson_titles`;
  const r = exec(supabaseBin, ["db", "query", "--linked", sql, "--output", "json"]);
  if (r.status !== 0) throw new Error(`read-only published question lookup failed: ${(r.stderr || r.stdout).slice(-900)}`);
  fs.writeFileSync(path.join(work, `${slug(c.code)}-published-query.json`), r.stdout);
  let parsed; try { parsed = JSON.parse(r.stdout); } catch { throw new Error("could not parse read-only published question query result"); }
  const result = Array.isArray(parsed) ? parsed[0] : parsed?.rows?.[0];
  const questions = result?.questions;
  if (!Array.isArray(questions)) throw new Error("published question query returned an unexpected shape");
  if (Number(c.questions) > 0 && questions.length === 0) throw new Error(`${c.code}: top-up row says it has questions but the live lookup returned none`);
  return { paper: { courseCode: c.code, questions }, folder: null, titles: Array.isArray(result.lesson_titles) ? result.lesson_titles : [] };
}
function queryJson(sql, label) {
  const r = exec(supabaseBin, ["db", "query", "--linked", sql, "--output", "json"]);
  if (r.status !== 0) throw new Error(`${label} read-only lookup failed: ${(r.stderr || r.stdout).slice(-900)}`);
  let parsed; try { parsed = JSON.parse(r.stdout); } catch { throw new Error(`${label} returned invalid JSON`); }
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed?.rows)) return parsed.rows;
  if (parsed && typeof parsed === "object") return [parsed];
  throw new Error(`${label} returned an unexpected shape`);
}
const sqlQuote = value => String(value).replaceAll("'", "''");
function publishedLessonText(courseCode) {
  const code = sqlQuote(courseCode.toUpperCase());
  const sql = `select coalesce(jsonb_agg(jsonb_build_object('title',v.title,'blocks',v.blocks) order by l.position),'[]'::jsonb) as lessons from public.courses c join public.lessons l on l.course_id=c.id join public.lesson_versions v on v.lesson_id=l.id and v.status='published' where c.code='${code}'`;
  const row = queryJson(sql, `${courseCode} lesson context`)[0];
  return row?.lessons ?? [];
}
function exportExplanationCandidates() {
  // Column names are defined by content_versioning.sql, practice_option_corrections.sql,
  // past_question_bank.sql, and the public course/lesson tables.
  const bank = queryJson(`select c.code as course_code, q.logical_key, v.id::text as version_id, v.prompt,
    k.correct_option_id::text as correct_option_id,
    coalesce(jsonb_agg(jsonb_build_object('id',o.id::text,'text',o.body,'position',o.position) order by o.position),'[]'::jsonb) as options,
    coalesce(jsonb_object_agg(e.option_id::text,e.explanation) filter(where e.option_id is not null),'{}'::jsonb) as existing_reasons
    from public.question_versions v join public.questions q on q.id=v.question_id
    join public.courses c on c.id=q.course_id join public.question_options o on o.question_version_id=v.id
    left join private.question_answer_keys k on k.question_version_id=v.id
    left join private.question_option_explanations e on e.question_version_id=v.id and e.option_id=o.id
    where v.status='published' and q.pool in ('learning','battle')
    group by c.code,q.logical_key,v.id,v.prompt,k.correct_option_id
    order by case when upper(c.code)='ENT 211' then 0 else 1 end,c.code,q.logical_key`, "published bank export");
  const papers = queryJson(`select c.code as course_code,b.id as paper_id,v.revision,v.document
    from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision
    join public.courses c on c.id=b.course_id where b.deleted_at is null
    order by case when upper(c.code)='ENT 211' then 0 else 1 end,c.code,b.id`, "published past-paper export");
  const checkpoints = queryJson(`select c.code as course_code,l.id::text as lesson_id,v.id::text as lesson_version_id,
    v.title,v.blocks from public.courses c join public.lessons l on l.course_id=c.id
    join public.lesson_versions v on v.lesson_id=l.id and v.status='published'
    where exists(select 1 from jsonb_array_elements(v.blocks) b where b->>'type'='checkpoint')
    order by case when upper(c.code)='ENT 211' then 0 else 1 end,c.code,l.position`, "published checkpoint export");
  return { bank, papers, checkpoints };
}
async function explanationJob() {
  const dir = path.join(work, "explanations"); fs.mkdirSync(dir, { recursive: true });
  const manifestPath = path.join(dir, "progress.json");
  let progress = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : null;
  if (!progress) {
  const exported = exportExplanationCandidates();
    const scheduleRows = parseCsv(fs.readFileSync(path.join(here, "schedule.csv"), "utf8"));
    const students = new Map(scheduleRows.map(r => [r.code.toUpperCase(), Number(r.students) || 0]));
    const normalize = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const needsReason = (q, o) => {
      const r = String(q.existing_reasons?.[o.id] || "").trim(), nr = normalize(r), no = normalize(o.text);
      if (!r) return true;
      if (no && (nr.includes(no) || no.includes(nr))) return true;
      const same = q.options.filter(other => other.id !== o.id && normalize(q.existing_reasons?.[other.id]) === nr && nr).length;
      return same > 0;
    };
    const repeatScore = q => {
      const rs = q.existing_reasons || {}, values = q.options.map(o => normalize(rs[o.id])).filter(Boolean);
      let score = q.options.filter(o => {
        const reason = normalize(rs[o.id]), option = normalize(o.text);
        return reason && option && (reason.includes(option) || option.includes(reason));
      }).length;
      score += values.length - new Set(values).size;
      return score;
    };
    const todo = exported.bank.filter(q => q.options.some(o => needsReason(q, o)) || repeatScore(q) > 0);
    todo.sort((a, b) => (a.course_code.toUpperCase() === "ENT 211" ? 0 : 1) - (b.course_code.toUpperCase() === "ENT 211" ? 0 : 1)
      || repeatScore(b) - repeatScore(a) || (students.get(b.course_code.toUpperCase()) || 0) - (students.get(a.course_code.toUpperCase()) || 0)
      || a.course_code.localeCompare(b.course_code) || a.logical_key.localeCompare(b.logical_key));
    const batches = [];
    for (let i = 0; i < todo.length; i += 40) batches.push(todo.slice(i, i + 40));
    progress = { done: [], batches: batches.map((qs, i) => ({ index: i + 1, course: qs[0]?.course_code || "", rows: qs })) };
    fs.writeFileSync(path.join(dir, "published-export.json"), JSON.stringify(exported, null, 2) + "\n");
    fs.writeFileSync(manifestPath, JSON.stringify(progress, null, 2) + "\n");
    const report = ["# Explanation job schema notes", "", `Exported ${exported.bank.length} published bank questions, ${exported.checkpoints.length} lessons with checkpoints, and ${exported.papers.length} published past papers.`, "", "Checkpoint reasons live inside public.lesson_versions.blocks, whose published versions are immutable. Past-paper reasons live in private.past_paper_versions.document, also immutable. Neither source has rows in private.question_option_explanations; this job therefore exports these sources but does not generate apply SQL for them. Saved question-bank attempts resolve correction data from the question version at display time; newly inserted option reason rows are visible to already saved attempts that reveal feedback.", ""].join("\n");
    fs.writeFileSync(path.join(dir, "REPORT.md"), report);
  }
  const batch = progress.batches.find(b => !progress.done.includes(b.index));
  if (!batch) return null;
  const batchFile = path.join(dir, `batch-${String(batch.index).padStart(4, "0")}.json`);
  if (!fs.existsSync(batchFile)) {
    const payload = batch.rows.map(q => ({ id: q.version_id, prompt: q.prompt, correct_option_id: q.correct_option_id,
      options: q.options.map(o => ({ id: o.id, text: o.text })), reasons: {}, skip: "" }));
    fs.writeFileSync(batchFile, JSON.stringify(payload, null, 2) + "\n");
    const context = new Map();
    for (const q of batch.rows) if (!context.has(q.course_code)) context.set(q.course_code, publishedLessonText(q.course_code));
    fs.writeFileSync(path.join(dir, `context-${String(batch.index).padStart(4, "0")}.json`), JSON.stringify(Object.fromEntries(context), null, 2) + "\n");
  }
  const prompt = `Read batch-${String(batch.index).padStart(4, "0")}.json and its matching context-${String(batch.index).padStart(4, "0")}.json. Write complete plain-text reasons for every option, 8 to 25 words each, based on the published lesson text. Do not change IDs, prompts, options, order, or correct_option_id. If the keyed answer is doubtful, use skip with a concise reason and leave reasons empty. Write the updated JSON to batch-${String(batch.index).padStart(4, "0")}.json only.`;
  let valid = false, output = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    codexAsk(dir, attempt ? `${prompt}\nFix only checker failures from: ${output}` : prompt);
    const checked = exec(process.execPath, [explanationCheck, batchFile]); output = `${checked.stdout || ""}${checked.stderr || ""}`;
    let shapeFailures = [];
    try {
      for (const q of JSON.parse(fs.readFileSync(batchFile, "utf8"))) if (!q.skip) for (const option of q.options || []) {
        const reason = String(q.reasons?.[option.id] || "").trim(), words = reason ? reason.split(/\s+/).length : 0;
        if (reason && (words < 8 || words > 25)) shapeFailures.push(`${q.id}/${option.id}: reason must contain 8 to 25 words`);
      }
    } catch (e) { shapeFailures.push(`batch JSON could not be parsed: ${e.message}`); }
    if (shapeFailures.length) output += `\n${shapeFailures.join("\n")}`;
    if (checked.status === 0 && !shapeFailures.length) { valid = true; break; }
  }
  if (!valid) return { skipped: `explanation batch ${batch.index} failed checks: ${output.slice(-700)}` };
  const generated = JSON.parse(fs.readFileSync(batchFile, "utf8"));
  const byId = new Map(generated.map(q => [q.id, q]));
  const updates = [];
  for (const source of batch.rows) {
    const q = byId.get(source.version_id);
    if (!q || q.skip) continue;
    for (const option of source.options) if (!source.existing_reasons?.[option.id] ||
      normalizeReason(source.existing_reasons?.[option.id], option.text) ||
      source.options.some(other => other.id !== option.id &&
        String(source.existing_reasons?.[other.id] || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") ===
        String(source.existing_reasons?.[option.id] || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ""))) {
      const reason = String(q.reasons?.[option.id] || "").trim();
      if (!reason) continue;
      updates.push({ version: source.version_id, option: option.id, reason });
    }
  }
  const sqlLiteral = s => `'${String(s).replaceAll("'", "''")}'`;
  const values = updates.map(u => `(${sqlLiteral(u.version)}::uuid,${sqlLiteral(u.option)}::uuid,${sqlLiteral(u.reason)})`).join(",\n");
  const base = `explanations-${String(batch.index).padStart(4, "0")}`;
  const applySql = values
    ? `-- Prepared only; never execute automatically.\ninsert into private.question_option_explanations(question_version_id,option_id,explanation) values\n${values}\non conflict(question_version_id,option_id) do update set explanation=excluded.explanation;\n`
    : "-- Prepared only; this batch had no accepted option reasons to apply.\n";
  // Restore prior rows exactly if one existed; otherwise remove only this batch's inserted row.
  const undoSql = `-- Prepared only; restores pre-job values for existing rows.\n${updates.map(u => sourceRowBefore(batch.rows,u.version,u.option)
    ? `update private.question_option_explanations set explanation=${sqlLiteral(sourceRowBefore(batch.rows,u.version,u.option))} where question_version_id=${sqlLiteral(u.version)}::uuid and option_id=${sqlLiteral(u.option)}::uuid;`
    : `delete from private.question_option_explanations where question_version_id=${sqlLiteral(u.version)}::uuid and option_id=${sqlLiteral(u.option)}::uuid;`).join("\n")}\n`;
  fs.writeFileSync(path.join(dir, `${base}-apply.sql`), applySql);
  fs.writeFileSync(path.join(dir, `${base}-undo.sql`), undoSql);
  const publishRows = new Map();
  for (const u of updates) {
    if (!publishRows.has(u.version)) {
      const source = batch.rows.find(r => r.version_id === u.version);
      publishRows.set(u.version, { id: u.version, prompt: source?.prompt || "", options: [], reasons: {}, skip: "" });
    }
    const q = publishRows.get(u.version);
    q.options.push({ id: u.option, text: batch.rows.find(r => r.version_id === u.version)?.options.find(o => o.id === u.option)?.text || "" });
    q.reasons[u.option] = u.reason;
  }
  fs.writeFileSync(path.join(dir, `batch-${String(batch.index).padStart(4, "0")}-publish.json`), JSON.stringify([...publishRows.values()], null, 2) + "\n");
  progress.done.push(batch.index); fs.writeFileSync(manifestPath, JSON.stringify(progress, null, 2) + "\n");
  await (await import("./publish.mjs")).publishReady();
  const countLine = `${new Date().toISOString()} explanations batch ${batch.index}: ${batch.rows.length} questions; ${updates.length} option reasons; ${generated.filter(q => q.skip).length} skipped; prepared`;
  fs.appendFileSync(path.join(here, "LOG.md"), countLine + "\n");
  log(countLine);
  return { explanations: true, count: batch.rows.length };
}
function sourceRowBefore(rows, version, option) {
  return rows.find(q => q.version_id === version)?.existing_reasons?.[option] ?? null;
}
function normalizeReason(reason, option) {
  const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const r = norm(reason), o = norm(option);
  return Boolean(r && o && (r.includes(o) || o.includes(r)));
}
const countTypes = qs => ({ mcq: qs.filter(q => (q.type || (Array.isArray(q.options) && q.options.length ? "mcq" : "written")) === "mcq").length, written: qs.filter(q => (q.type || (Array.isArray(q.options) && q.options.length ? "mcq" : "written")) === "written").length });
function shuffleAnswers(dir) {
  const orderFor = index => { const base = [2, 0, 3, 1]; const shift = index % 4; return base.map((_, i) => base[(i + shift) % 4]); };
  const shuffle = (item, key, index) => {
    if (!Array.isArray(item.options) || item.options.length !== 4 || !Number.isInteger(item[key]) || item[key] < 0 || item[key] > 3) return;
    const oldOptions = item.options.slice(), oldReasons = item.option_explanations || {}, order = orderFor(index);
    item.options = order.map(old => oldOptions[old]);
    const reasons = {}; order.forEach((old, next) => { if (oldReasons[old] !== undefined) reasons[String(next)] = oldReasons[old]; });
    item.option_explanations = reasons;
    item[key] = order.indexOf(item[key]);
  };
  const examFile = path.join(dir, "exam-questions.json"), paper = JSON.parse(fs.readFileSync(examFile, "utf8"));
  let index = 0;
  for (const q of paper.questions || []) if (q.type === "mcq") shuffle(q, "correct", index++);
  fs.writeFileSync(examFile, JSON.stringify(paper, null, 2) + "\n");
  const lessonsFile = path.join(dir, "lessons.json");
  if (fs.existsSync(lessonsFile)) {
    const lessons = JSON.parse(fs.readFileSync(lessonsFile, "utf8")); index = 0;
    for (const lesson of lessons) for (const block of lesson.blocks || []) if (block.type === "checkpoint") shuffle(block, "correct_index", index++);
    fs.writeFileSync(lessonsFile, JSON.stringify(lessons, null, 2) + "\n");
  }
}
const rules = `Write original, accurate Senns course content from the official NUC CCMAS outline. Never invent an outline. Save outline text and URL in outline.txt. Use the keys and structure in sample files. Every formula in strings must be inside \\( \\) as LaTeX; naira inside maths is \\text{N}. No filler or duplicate prompts. Every reason and solution is a full sentence of 8 to 25 words that explains why; it must not equal or restate its option or question. Every MCQ has four distinct options, a correct index, and a reason for every option. Never use “textbook”, “notes”, “chapter”, or “the passage” in questions/options/reasons. Videos must be real IDs found through search and each must be confirmed using YouTube oEmbed. Do not claim lecturer review.`;
function brief(c, dir) {
  const s = slug(c.code), newCourse = Number(c.lessons) === 0;
  const resume = fs.existsSync(path.join(dir, "lessons.json")) || fs.existsSync(path.join(dir, "exam-questions.json")) ? "Resume from the files already in this work folder. Inspect and preserve valid work; repair or complete it instead of starting over." : "Start the course files in this work folder.";
  if (newCourse) return `${resume} Create a new course ${c.code}, ${c.title}, using the official NUC CCMAS outline that matches both code and title. If none matches, create outline.txt beginning exactly NO OUTLINE and stop. Create lessons.json (5 modules, 15–18 lessons, 270–320 teaching words each, one checkpoint, five flashcards, and one valid example block each), exam-questions.json (exactly 61 MCQ and 6 written), videos.json (one confirmed real relevant video per lesson). IDs and logical keys use ${s} and ${date}. source_reference is "Written by Senns from the NUC CCMAS outline for ${c.code}". ${rules}`;
  const published = JSON.parse(fs.readFileSync(path.join(dir, "existing.json"), "utf8"));
  return `Top up ${c.code}, ${c.title}. existing.json contains all published questions and IDs; lesson-titles.json contains current published lesson titles. Keep every existing question and ID unchanged. Create exam-questions.json containing only additions, enough that the combined published and added set is exactly 61 MCQ and 6 written. Keep the additions file's top-level keys exactly the same as sample/exam-questions.json. Never rewrite or copy existing questions into the additions file. Make new unique IDs. No lessons, no videos, and no release.sql for a top-up. ${rules}`;
}
function check(dir, c, baseline) {
  const r = exec(process.execPath, [checks, dir, c.type, String(baseline.mcq), String(baseline.written)]);
  return { ok: r.status === 0, output: `${r.stdout || ""}${r.stderr || ""}`.trim() };
}
function syncSchedule(rows) {
  const latest = new Map(parseCsv(fs.readFileSync(path.join(here, "schedule.csv"), "utf8")).map(r => [r.code.toUpperCase(), r]));
  for (const row of rows) if (latest.has(row.code.toUpperCase())) Object.assign(row, latest.get(row.code.toUpperCase()));
}
function contentFailures(dir) {
  const paper = JSON.parse(fs.readFileSync(path.join(dir, "exam-questions.json"), "utf8")), failures = [];
  const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  for (const q of paper.questions || []) if (q.type === "mcq") for (const [i, option] of (q.options || []).entries()) {
    const reason = String(q.option_explanations?.[i] ?? q.option_explanations?.[String(i)] ?? "").trim(), words = reason.split(/\s+/).filter(Boolean).length;
    const a = norm(option), b = norm(reason), prompt = norm(q.prompt);
    if (words < 8 || words > 25 || !/[.!?]$/.test(reason)) failures.push(`${q.id} option ${i}: reason must be a full 8–25 word sentence explaining why`);
    if (a && (a === b || (b.includes(a) && b.length <= a.length * 1.3 + 15))) failures.push(`${q.id} option ${i}: reason restates its option`);
    if (prompt && b === prompt) failures.push(`${q.id} option ${i}: reason restates its question`);
  }
  for (const q of paper.questions || []) for (const field of ["solution", "explanation", "answer"]) if (typeof q[field] === "string" && q[field].trim()) {
    const solution = q[field].trim(), s = norm(solution), prompt = norm(q.prompt), words = solution.split(/\s+/).length;
    if (words < 8 || words > 25 || !/[.!?]$/.test(solution)) failures.push(`${q.id} ${field}: must be a full 8–25 word sentence explaining why`);
    if ((prompt && (s.includes(prompt) || prompt.includes(s))) || (q.options || []).some(o => norm(o) && (s === norm(o) || (s.includes(norm(o)) && s.length <= norm(o).length * 1.3 + 15)))) failures.push(`${q.id} ${field}: restates its option or question`);
  }
  return failures;
}
function git(...args) { return exec(gitBin, args); }
function commitAndPush(paths, code) {
  for (const p of paths) { const add = git("add", "--", p); if (add.status !== 0) throw new Error(`git add ${p} failed: ${add.stderr || add.stdout}`); }
  const commit = git("commit", "-m", `${code}: content queue result`, "--", ...paths);
  if (commit.status !== 0) throw new Error(`git commit failed: ${commit.stderr || commit.stdout}`);
  const pull = git("pull", "--rebase", "--autostash", "origin", "main");
  if (pull.status !== 0) throw new Error(`git pull --rebase failed: ${pull.stderr || pull.stdout}`);
  const push = git("push", "origin", "main");
  if (push.status !== 0) throw Object.assign(new Error(`git push failed: ${push.stderr || push.stdout}`), { postCommitPushFailure: true });
}
let activeOutput = null, activeLibraryBackup = null;
async function addVideos(dir) {
  const vf = path.join(dir, "videos.json"); if (!fs.existsSync(vf)) return 0;
  const rows = JSON.parse(fs.readFileSync(vf, "utf8")); let source = fs.readFileSync(library, "utf8").replace(/\r\n/g, "\n"), added = 0;
  const titles = new Set();
  for (const v of rows) {
    if (!/^[\w-]{11}$/.test(v.youtube_id) || !v.lesson_title) continue;
    if (titles.has(v.lesson_title) || source.includes(JSON.stringify(v.lesson_title) + ": [")) continue;
    titles.add(v.lesson_title);
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v.youtube_id}`).catch(() => null);
    if (!res?.ok) continue;
    const info = await res.json(); v.oembed_verified = true;
    const at = source.indexOf("\n};\nexport function curatedVideosForLesson");
    if (at < 0) throw new Error("could not locate video library insertion point");
    source = source.slice(0, at) + `\n  ${JSON.stringify(v.lesson_title)}: [{ youtube_id: ${JSON.stringify(v.youtube_id)}, title: ${JSON.stringify(`${info.title} | ${info.author_name}`)} }],` + source.slice(at);
    added++;
  }
  fs.writeFileSync(vf, JSON.stringify(rows, null, 2) + "\n");
  const original = fs.readFileSync(library);
  const eol = original.includes(Buffer.from("\r\n")) ? "\r\n" : "\n";
  fs.writeFileSync(library, source.replace(/\r?\n/g, eol));
  const typed = exec(process.execPath, [tsc, "--noEmit", "-p", path.join(repo, "apps/web/tsconfig.json")]);
  if (typed.status !== 0) { fs.writeFileSync(library, original); throw new Error(`video library type check failed: ${(typed.stdout || "") + (typed.stderr || "")}`); }
  return added;
}
async function processCourse(row) {
  const type = Number(row.lessons) > 0 ? "topup" : "new";
  const c = { ...row, type }, s = slug(row.code);
  const expectedDir = path.join(work, `${s}-${type}`);
  const ecoDraft = /^ECO\s*203$/i.test(row.code) ? path.join(work, "eco-203") : null;
  const dir = ecoDraft && fs.existsSync(ecoDraft) && !fs.existsSync(expectedDir) ? ecoDraft : expectedDir;
  fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(path.join(work, "STOP"))) return "stopped";
  const baseline = type === "topup" ? getPublished(c) : { paper: { questions: [] }, folder: null };
  const prior = countTypes(baseline.paper.questions || []);
  if (type === "topup") {
    fs.writeFileSync(path.join(dir, "existing.json"), JSON.stringify(baseline.paper, null, 2) + "\n");
    const titles = baseline.folder ? JSON.parse(fs.readFileSync(path.join(repo, baseline.folder, "lessons.json"), "utf8")).map(l => l.title) : (baseline.titles || []);
    fs.writeFileSync(path.join(dir, "lesson-titles.json"), JSON.stringify(titles, null, 2) + "\n");
    fs.writeFileSync(path.join(dir, "existing-prompts.json"), JSON.stringify((baseline.paper.questions || []).map(q => ({ id: q.id, prompt: q.prompt })), null, 2) + "\n");
  }
  const sample = "sen-301-20261228";
  if (sample) for (const f of ["lessons.json", "exam-questions.json"]) if (!fs.existsSync(path.join(dir, "sample", f))) { fs.mkdirSync(path.join(dir, "sample"), { recursive: true }); fs.copyFileSync(path.join(content, sample, f), path.join(dir, "sample", f)); }
  fs.copyFileSync(schemas, path.join(dir, "sample", "schemas.ts"));
  const target = { mcq: Math.max(0, 61 - prior.mcq), written: Math.max(0, 6 - prior.written) };
  let errors = 0, result = "", validatorOk = false;
  let shuffled = false;
  for (let attempt = 0; attempt <= 4; attempt++) {
    const instruction = `Follow sample/schemas.ts. Type all text yourself; never generate it by script or template (drafts made that way are rejected). videos.json must be [{"lesson_title","youtube_id","title"}]. Run exactly: node ${JSON.stringify(tsx)} ${JSON.stringify(validator)} . and fix until output starts with "0 problems".`;
    if (attempt === 0) codexAsk(dir, `${brief(c, dir)} ${instruction}`);
    else {
      const lines = result.split(/\r?\n/), chunks = []; let chunk = "";
      for (const line of lines) {
        if (chunk.length + line.length > 7000 && chunk) { chunks.push(chunk); chunk = ""; }
        chunk += `${chunk ? "\n" : ""}${line}`;
      }
      if (chunk) chunks.push(chunk);
      for (const failures of chunks) codexAsk(dir, `Fix only this complete chunk of check failures; preserve all valid material and published questions:\n${failures}\n${instruction}\n${rules}`);
    }
    if (fs.existsSync(path.join(dir, "outline.txt")) && fs.readFileSync(path.join(dir, "outline.txt"), "utf8").startsWith("NO OUTLINE")) return { skipped: "no matching NUC CCMAS outline" };
    if (!shuffled) { shuffleAnswers(dir); shuffled = true; }
    const v = exec(process.execPath, [tsx, validator, dir]);
    const q = check(dir, c, prior), content = contentFailures(dir); result = `${v.stdout || ""}${v.stderr || ""}\n${q.output}${content.length ? `\n${content.join("\n")}` : ""}`;
    validatorOk = (v.stdout || "").startsWith("0 problems");
    if (validatorOk && q.ok && !content.length) break;
    errors++;
  }
  if (!validatorOk) return { skipped: `validator did not report 0 problems after four fix rounds: ${result}`, retryable: true };
  if (errors >= 4 || result) { const v = check(dir, c, prior), content = contentFailures(dir); if (!v.ok || content.length) return { skipped: `checks failed after four fix rounds: ${v.output}${content.length ? `\n${content.join("\n")}` : ""}`, retryable: true }; }
  // Blind review sees only prompts/options and records its independent keys.
  let paper = JSON.parse(fs.readFileSync(path.join(dir, "exam-questions.json"), "utf8"));
  const blindDir = path.join(dir, "blind"); fs.mkdirSync(blindDir, { recursive: true });
  const solveBlind = () => {
    fs.writeFileSync(path.join(blindDir, "prompts.json"), JSON.stringify(paper.questions.filter(q => q.type === "mcq").map(({ id, prompt, options }) => ({ id, prompt, options })), null, 2));
    codexAsk(blindDir, "Read only prompts.json. Independently solve every question from its prompt and options. Write answers.json as an object mapping id to zero-based option index. Recompute every numerical sum. Do not read parent folder.");
    return JSON.parse(fs.readFileSync(path.join(blindDir, "answers.json"), "utf8"));
  };
  // The published course code is fixed here, not left to the model.
  if (type === "topup" && paper.courseCode !== row.code) { paper.courseCode = row.code; fs.writeFileSync(path.join(dir, "exam-questions.json"), JSON.stringify(paper, null, 2) + "\n"); }
  let blind = solveBlind();
  let mismatches = paper.questions.filter(q => q.type === "mcq" && blind[q.id] !== q.correct);
  for (let round = 0; mismatches.length && round < 3; round++) {
    codexAsk(dir, round === 0 ? `Resolve these blind-solve disagreements from scratch: ${mismatches.map(q => q.id).join(", ")}. Fix ambiguous/wrong items, preserving unaffected items.` : `Drop these doubtful questions from exam-questions.json and write a different, unambiguous replacement for each, keeping the same id and the same rules: ${mismatches.map(q => q.id).join(", ")}. Change nothing else.`);
    paper = JSON.parse(fs.readFileSync(path.join(dir, "exam-questions.json"), "utf8"));
    blind = solveBlind();
    mismatches = paper.questions.filter(q => q.type === "mcq" && blind[q.id] !== q.correct);
  }
  {
    if (mismatches.length) return { skipped: `unsettled blind-solve mismatches: ${mismatches.map(q => q.id).join(", ")}`, retryable: true };
  }
  const finalCheck = check(dir, c, prior); if (!finalCheck.ok) return { skipped: `checks failed after blind solve: ${finalCheck.output}`, retryable: true };
  const examBytes = fs.readFileSync(path.join(dir, "exam-questions.json"));
  fs.writeFileSync(path.join(dir, "blind-result.json"), JSON.stringify({ sha256: (await import("node:crypto")).createHash("sha256").update(examBytes).digest("hex"), mismatches: 0, answers: blind }, null, 2) + "\n");
  if (type === "new") {
    const out = path.join(content, `${s}-${date}`); fs.mkdirSync(out, { recursive: true });
    activeOutput = out;
    for (const f of ["lessons.json", "exam-questions.json", "outline.txt", "videos.json", "blind-result.json"]) if (fs.existsSync(path.join(dir, f))) fs.copyFileSync(path.join(dir, f), path.join(out, f));
    const release = exec(pythonBin, [path.join(here, "release.py"), path.relative(repo, out)]);
    if (release.status !== 0) throw new Error(`release.py failed: ${release.stderr || release.stdout}`);
  } else {
    const out = path.join(content, `${s}-topup-${date}`); fs.mkdirSync(out, { recursive: true });
    activeOutput = out;
    for (const f of ["exam-questions.json", "blind-result.json"]) fs.copyFileSync(path.join(dir, f), path.join(out, f));
  }
  if (type === "new") {
    activeLibraryBackup = path.join(dir, "curated-video-library.backup");
    fs.copyFileSync(library, activeLibraryBackup);
  }
  const videos = type === "new" ? await addVideos(dir) : 0;
  if (type === "new") fs.copyFileSync(path.join(dir, "videos.json"), path.join(activeOutput, "videos.json"));
  const stage = type === "new" ? path.relative(repo, path.join(content, `${s}-${date}`)) : path.relative(repo, path.join(content, `${s}-topup-${date}`));
  return { ready: true, stage, counts: type === "topup" ? { mcq: prior.mcq + target.mcq, written: prior.written + target.written } : countTypes(paper.questions), mismatches: mismatches.length, videos };
}

fs.mkdirSync(work, { recursive: true });
let lock;
try { lock = fs.openSync(lockPath, "wx"); }
catch {
  let pid = 0; try { pid = Number(fs.readFileSync(lockPath, "utf8")); } catch {}
  let alive = false; if (pid > 0) try { process.kill(pid, 0); alive = true; } catch (e) { alive = e.code === "EPERM"; }
  if (alive) { console.error(`Runner already active (PID ${pid}).`); process.exit(2); }
  try { fs.unlinkSync(lockPath); lock = fs.openSync(lockPath, "wx"); } catch { console.error("Could not acquire runner lock."); process.exit(2); }
}
fs.writeFileSync(lock, String(process.pid)); fs.closeSync(lock); log(`runner started; PID ${process.pid}; model ${model}`);
let failures = 0;
try {
  const rows = parseCsv(fs.readFileSync(path.join(here, "schedule.csv"), "utf8"));
  const eco = rows.find(r => /^ECO\s*203$/i.test(r.code) && r.state === "todo");
  if (eco && !fs.existsSync(path.join(work, "STOP"))) {
    try {
      const outcome = await processCourse(eco);
      if (outcome?.ready || outcome?.skipped) {
        if (outcome.skipped) { eco.state = outcome.retryable ? "todo" : `skipped: ${outcome.skipped}`; courseLog(`${eco.code}: ${outcome.retryable ? "check failure remains retryable" : "skipped"}; ${outcome.skipped}; counts unavailable; mismatches unavailable`); }
        else { eco.state = "ready"; courseLog(`${eco.code}: ${outcome.counts.mcq} MCQ, ${outcome.counts.written} written; ${outcome.mismatches} blind mismatches; passed gates`); }
        saveSchedule(rows);
        if (outcome.ready) { await (await import("./publish.mjs")).publishReady(); syncSchedule(rows); commitAndPush([outcome.stage, "apps/web/components/lesson/curated-video-library.ts", "scripts/content/schedule.csv", "scripts/content/LOG.md", "scripts/content/run.mjs", "scripts/content/HANDOVER.md", "scripts/content/check-explanations.mjs", "scripts/content/publish.mjs"], eco.code); }
        else commitAndPush(["scripts/content/schedule.csv", "scripts/content/LOG.md", "scripts/content/run.mjs", "scripts/content/HANDOVER.md", "scripts/content/check-explanations.mjs"], eco.code);
      }
    } catch (e) {
      log(`ECO 203: priority course failed (${String(e.message).slice(0, 700)})`);
      if (e.postCommitPushFailure || e.usage) throw e;
      failures++;
    }
    if (once || failures >= 3) { log("runner finished"); process.exitCode = failures >= 3 ? 1 : 0; }
  }
  if (!(once && eco)) {
  let explanationHandled = false;
  const handoverText = fs.readFileSync(handover, "utf8");
  if (/^## (Job: fix explanations|Explanation batches)/m.test(handoverText)) {
    try {
      const outcome = await explanationJob();
      if (outcome) {
        if (once) { log("runner finished after one explanations batch"); explanationHandled = true; }
        if (!once) for (let o; (o = await explanationJob()) && !o.skipped;) if (fs.existsSync(path.join(work, "STOP"))) break;
      }
    } catch (e) {
      if (e.usage) { log("STOP: ChatGPT usage limit reached during explanations; restart to resume"); explanationHandled = true; }
      else {
      failures++; log(`explanations job failed (${String(e.message).slice(0, 700)}); restart to resume`);
      explanationHandled = true;
      }
    }
  }
  if (!explanationHandled) {
  const topups = rows.filter(r => r.state === "todo" && Number(r.lessons) > 0 && Number(r.questions) < 60).sort((a,b) => Number(b.students)-Number(a.students));
  const newCourses = rows.filter(r => r.state === "todo" && Number(r.lessons) === 0 && !/^AUE-/i.test(r.code) && !["AUE-GST 100", "AUE-GST 131"].includes(r.code)).sort((a,b) => Number(b.students)-Number(a.students) || a.code.localeCompare(b.code));
  const queue = [...topups, ...newCourses];
  for (const row of queue) {
    if (fs.existsSync(path.join(work, "STOP"))) { log("STOP file found; cleanly stopping between courses"); break; }
    try {
      const outcome = await processCourse(row);
      if (outcome === "stopped") break;
      if (outcome?.skipped) {
        row.state = outcome.retryable ? "todo" : `skipped: ${outcome.skipped}`; failures++;
        courseLog(`${row.code}: ${outcome.retryable ? "check failure remains retryable" : "skipped"}; ${outcome.skipped}; counts unavailable; mismatches unavailable`);
        saveSchedule(rows);
        commitAndPush(["scripts/content/schedule.csv", "scripts/content/LOG.md", "scripts/content/run.mjs", "scripts/content/HANDOVER.md", "scripts/content/check-explanations.mjs"], row.code);
      }
      else if (outcome?.ready) {
        row.state = "ready"; failures = 0;
        courseLog(`${row.code}: ${outcome.counts.mcq} MCQ, ${outcome.counts.written} written; ${outcome.mismatches} blind mismatches; passed gates`);
        saveSchedule(rows);
        await (await import("./publish.mjs")).publishReady(); syncSchedule(rows);
        const paths = [outcome.stage, "apps/web/components/lesson/curated-video-library.ts", "scripts/content/schedule.csv", "scripts/content/LOG.md", "scripts/content/run.mjs", "scripts/content/HANDOVER.md", "scripts/content/check-explanations.mjs"];
        paths.push("scripts/content/publish.mjs");
        commitAndPush(paths, row.code);
      }
      activeOutput = null;
      if (activeLibraryBackup) { try { fs.unlinkSync(activeLibraryBackup); } catch {} activeLibraryBackup = null; }
      saveSchedule(rows);
    } catch (e) {
      if (!e.postCommitPushFailure && activeOutput) { try { fs.rmSync(activeOutput, { recursive: true, force: true }); } catch {} activeOutput = null; }
      if (!e.postCommitPushFailure && activeLibraryBackup) { try { fs.copyFileSync(activeLibraryBackup, library); fs.unlinkSync(activeLibraryBackup); } catch {} activeLibraryBackup = null; }
      if (e.postCommitPushFailure) { log(`${row.code}: STOP: commit succeeded but push failed; runner stopped so remote can be synchronized safely (${String(e.message).slice(0, 700)})`); break; }
      if (row.state === "ready") { row.state = "todo"; saveSchedule(rows); }
      if (e.usage) { log("STOP: ChatGPT usage limit reached; restart to resume from work folder"); break; }
      failures++; log(`${row.code}: failed (${String(e.message).slice(0, 700)}); consecutive failures ${failures}`);
      if (failures >= 2) { log("STOP: two publish or course failures in a row; restart to resume from work folder"); break; }
    }
    if (failures >= 2) { log("STOP: two failures in a row; restart to resume from work folder"); break; }
    if (once) break;
  }
  }
  }
  log("runner finished");
} finally { try { fs.unlinkSync(lockPath); } catch {} }
