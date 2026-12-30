// Fixed, reviewable publisher. SQL is assembled only from checked JSON and fixed templates.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const work = path.resolve(repo, "../Senns-codex-work");
const backups = path.resolve(repo, "../Senns-codex-work/backups");
const content = path.join(repo, "supabase/content");
const supabase = path.join(process.env.APPDATA || "", "npm/node_modules/supabase/dist/supabase.js");
const validator = path.join(here, "validate.mts");
const tsx = path.join(repo, "packages/core/node_modules/tsx/dist/cli.mjs");
const checkCourse = path.join(here, "check-course.mjs");
const checkExplanations = path.join(here, "check-explanations.mjs");

function query(sql) {
  const r = spawnSync(process.execPath, [supabase, "db", "query", "--linked", sql, "--output", "json"], { cwd: repo, encoding: "utf8", maxBuffer: 1 << 27 });
  if (r.status !== 0) throw new Error(`supabase db query failed: ${(r.stderr || r.stdout || "unknown error").slice(-1200)}`);
  try { return JSON.parse(r.stdout); } catch { throw new Error(`database query returned invalid JSON: ${r.stdout.slice(-500)}`); }
}
const rowsOf = result => Array.isArray(result) ? result : Array.isArray(result?.rows) ? result.rows : [];
const quote = s => `'${String(s).replaceAll("'", "''")}'`;
const jsonSql = o => `$senns$${JSON.stringify(o)}$senns$::jsonb`;
function runChecked(bin, args, cwd = repo) {
  const r = spawnSync(bin, args, { cwd, encoding: "utf8", maxBuffer: 1 << 27, timeout: 60 * 60 * 1000 });
  return { ok: r.status === 0, text: `${r.stdout || ""}${r.stderr || ""}`.trim() };
}
function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/), headers = lines.shift().split(",");
  return lines.map(line => {
    const cells = []; let value = "", quoted = false;
    for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"' && line[i + 1] === '"' && quoted) { value += '"'; i++; } else if (c === '"') quoted = !quoted; else if (c === "," && !quoted) { cells.push(value); value = ""; } else value += c; }
    cells.push(value); return Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]));
  });
}
function saveCsv(rows) {
  const heads = ["code", "title", "students", "lessons", "questions", "state"];
  rows.forEach(r => { r.state = String(r.state || "").replace(/\s*[\r\n]+\s*/g, " "); });
  const cell = x => /[",\r\n]/.test(String(x)) ? `"${String(x).replaceAll('"', '""')}"` : String(x);
  fs.writeFileSync(path.join(here, "schedule.csv"), [heads.join(","), ...rows.map(r => heads.map(h => cell(r[h] || "")).join(","))].join("\n") + "\n");
}
function logLine(text) { fs.appendFileSync(path.join(here, "LOG.md"), `${new Date().toISOString()} ${text}\n`); }
function dryRun(sql, label) {
  // The forced exception is inside the same transaction, so successful writes roll back.
  const r = spawnSync(process.execPath, [supabase, "db", "query", "--linked", `begin;\n${sql}\nDO $dry$ BEGIN RAISE EXCEPTION 'SENNS_DRY_RUN_ROLLBACK'; END $dry$;\nrollback;`, "--output", "json"], { cwd: repo, encoding: "utf8", maxBuffer: 1 << 27 });
  if (r.status === 0 || !`${r.stderr || ""}${r.stdout || ""}`.includes("SENNS_DRY_RUN_ROLLBACK")) throw new Error(`${label}: dry-run did not reach its forced rollback: ${(r.stderr || r.stdout || "unknown error").slice(-900)}`);
}
function execute(sql) { query(`begin;\n${sql}\ncommit;`); }
async function verifyCourse(folder, kind, mcq = 0, written = 0) {
  const v = runChecked(process.execPath, [tsx, validator, folder]);
  if (!v.ok || !v.text.startsWith("0 problems")) throw new Error(`validate.mts gate failed: ${v.text}`);
  const c = runChecked(process.execPath, [checkCourse, folder, kind, String(mcq), String(written)]);
  if (!c.ok) throw new Error(`check-course gate failed: ${c.text}`);
  const paper = JSON.parse(fs.readFileSync(path.join(folder, "exam-questions.json"), "utf8"));
  for (const q of paper.questions || []) {
    if (q.type !== "mcq") continue;
    const opts = q.options || [], reasons = q.option_explanations || {};
    for (let i = 0; i < opts.length; i++) {
      const reason = String(reasons[i] ?? reasons[String(i)] ?? "").trim();
      const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
      const a = norm(opts[i]), b = norm(reason), prompt = norm(q.prompt);
      const words = reason.split(/\s+/).filter(Boolean).length;
      if (words < 8 || words > 25 || !/[.!?]$/.test(reason) || b === a || (a && b.includes(a) && b.length <= a.length * 1.3 + 15) || b === prompt) throw new Error(`${q.id}: explanation must be an 8–25 word sentence and not restate its option or question`);
    }
    for (const field of ["explanation"]) if (typeof q[field] === "string" && q[field].trim()) {
      const sentence = q[field].trim(), s = norm(sentence), prompt = norm(q.prompt);
      if (sentence.split(/\s+/).filter(Boolean).length < 8 || sentence.split(/\s+/).length > 25 || !/[.!?]$/.test(sentence) || s === prompt || (q.options || []).some(o => norm(o) && (s === norm(o) || (s.includes(norm(o)) && s.length <= norm(o).length * 1.3 + 15)))) throw new Error(`${q.id}: ${field} must be an 8–25 word sentence and not restate an option or question`);
    }
  }
  if (kind === "new") for (const lesson of JSON.parse(fs.readFileSync(path.join(folder, "lessons.json"), "utf8"))) for (const block of lesson.blocks || []) if (block.type === "checkpoint") (block.options || []).forEach((option, i) => {
    const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const reason = String(block.option_explanations?.[i] || ""), a = norm(option), b = norm(reason);
    if (reason.split(/\s+/).filter(Boolean).length < 4 || b === a || (a && b.includes(a) && b.length <= a.length * 1.3 + 15)) throw new Error(`${lesson.title}: checkpoint needs a real reason for every option`);
  });
  const blindPath = path.join(folder, "blind-result.json"), examHash = createHash("sha256").update(fs.readFileSync(path.join(folder, "exam-questions.json"))).digest("hex");
  if (!fs.existsSync(blindPath)) throw new Error(`${folder}: blind-solve result is missing`);
  const blind = JSON.parse(fs.readFileSync(blindPath, "utf8"));
  if (blind.sha256 !== examHash || blind.mismatches !== 0) throw new Error(`${folder}: blind-solve result does not match this exam or has mismatches`);
  if (kind === "new") {
    const videos = JSON.parse(fs.readFileSync(path.join(folder, "videos.json"), "utf8"));
    if (!Array.isArray(videos) || videos.length !== JSON.parse(fs.readFileSync(path.join(folder, "lessons.json"), "utf8")).length) throw new Error(`${folder}: every lesson video must have successful oEmbed verification`);
    for (const video of videos) {
      const url = `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${encodeURIComponent(video.youtube_id)}`;
      const response = await fetch(url).catch(() => null);
      if (!response?.ok) throw new Error(`${folder}: YouTube oEmbed verification failed for ${video.lesson_title}`);
      const metadata = await response.json().catch(() => null);
      if (!metadata?.title || !metadata?.author_name) throw new Error(`${folder}: YouTube oEmbed returned incomplete metadata for ${video.lesson_title}`);
    }
  }
  return paper;
}
function adminSetup() {
  return `select user_id into v_admin from public.user_roles where role='admin' order by user_id limit 1;\nperform set_config('request.jwt.claim.sub',v_admin::text,true);\nperform set_config('request.jwt.claim.role','authenticated',true);\nperform set_config('request.jwt.claims',json_build_object('sub',v_admin::text,'role','authenticated','aal','aal1')::text,true);`;
}
function publishNew(folder, code, papers) {
  const sql = fs.readFileSync(path.join(folder, "release.sql"), "utf8");
  if (!sql.includes("admin_import_lessons_v1") || !sql.includes("admin_mutate_past_paper_v1")) throw new Error(`${code}: release.sql is missing fixed expected mutation calls`);
  const meta = JSON.parse(fs.readFileSync(path.join(folder, "lessons.json"), "utf8"));
  const positions = meta.map(l => Number(l.module_position)).filter(Number.isFinite);
  if (!positions.length) throw new Error(`${code}: lesson modules are missing`);
  const template = fs.readFileSync(path.join(here, "release_template.sql"), "utf8");
  const guard = `select 1 from public.modules where course_id=v_course and position between ${Math.min(...positions)} and ${Math.max(...positions)}`;
  const pythonJson = value => {
    const raw = JSON.stringify(value); let out = "", quoted = false, escaped = false;
    for (const ch of raw) {
      out += ch;
      if (quoted) { if (escaped) escaped = false; else if (ch === "\\") escaped = true; else if (ch === '"') quoted = false; }
      else if (ch === '"') quoted = true;
      else if (ch === "," || ch === ":") out += " ";
    }
    return out;
  };
  const expected = template.replaceAll("@GUARD@", guard).replaceAll("@CODE@", papers.courseCode)
    .replaceAll("@PID@", papers.id).replaceAll("@N@", String(meta.length))
    .replaceAll("@LESSONS@", pythonJson(meta)).replaceAll("@PAPER@", pythonJson(papers));
  if (sql.replace(/\r\n/g, "\n") !== expected.replace(/\r\n/g, "\n")) throw new Error(`${code}: release.sql does not exactly match the fixed release template and checked JSON`);
  const noLessons = rowsOf(query(`select count(*)::integer as count from public.modules m join public.courses c on c.id=m.course_id where c.code=${quote(code)} and m.position between ${Math.min(...positions)} and ${Math.max(...positions)}`))[0]?.count;
  const noPaper = rowsOf(query(`select count(*)::integer as count from private.past_paper_bank where id=${quote(papers.id)}`))[0]?.count;
  if (Number(noLessons) !== 0 || Number(noPaper) !== 0) throw new Error(`${code}: new-course guard found existing lessons in target modules or an existing exam set`);
  dryRun(sql, `${code} new course`);
  execute(sql);
  const paper = papers;
  const got = rowsOf(query(`select (select count(*) from public.lesson_versions v join public.lessons l on l.id=v.lesson_id join public.courses c on c.id=l.course_id where c.code=${quote(code)} and v.status='published') as lessons, (select jsonb_array_length(v.document->'questions') from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where b.id=${quote(paper.id)}) as questions`))[0];
  if (Number(got?.lessons) !== JSON.parse(fs.readFileSync(path.join(folder, "lessons.json"), "utf8")).length || Number(got?.questions) !== paper.questions.length) throw new Error(`${code}: post-publish count verification failed`);
}
function publishTopup(folder, code, additions, livePaperId) {
  const id = livePaperId || additions.id;
  const found = rowsOf(query(`select b.id,b.revision,b.university_id::text,b.course_id::text,b.department_ids,v.document from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where b.id=${quote(id)} and b.deleted_at is null`))[0];
  if (!found) throw new Error(`${code}: live paper ${id} was not found`);
  const current = typeof found.document === "string" ? JSON.parse(found.document) : found.document;
  const old = current.questions || [], next = [...old, ...additions.questions];
  const snapshot = JSON.parse(fs.readFileSync(path.join(work, `${code.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-topup`, "existing.json"), "utf8"));
  if (JSON.stringify(snapshot.questions) !== JSON.stringify(old)) throw new Error(`${code}: live questions differ from the checked top-up snapshot`);
  if (new Set(next.map(q => q.id)).size !== next.length || additions.questions.some(q => old.some(o => o.id === q.id))) throw new Error(`${code}: top-up duplicates an existing question ID`);
  const backupFile = path.join(backups, `${id}-${found.revision}-${Date.now()}.json`); fs.mkdirSync(backups, { recursive: true });
  fs.writeFileSync(backupFile, JSON.stringify({ revision: found.revision, document: current }, null, 2) + "\n");
  const document = { ...current, questions: next };
  const departments = Array.isArray(found.department_ids) ? `{${found.department_ids.join(",")}}` : String(found.department_ids || "{}");
  const sql = `DO $publish$ DECLARE v_before bigint; v_after bigint; v_admin uuid; v_saved jsonb; BEGIN\n${adminSetup()}\nselect revision into strict v_after from private.past_paper_bank where id=${quote(id)} for update;\nif v_after<>${Number(found.revision)} then raise exception 'STALE_REVISION'; end if;\nselect count(*) into v_before from private.notification_recipients;\nv_saved:=public.admin_mutate_past_paper_v1('save',${quote(id)},${Number(found.revision)},${quote(found.university_id)}::uuid,${quote(found.course_id)}::uuid,${quote(departments)}::uuid[],${jsonSql(document)});\nperform public.admin_mutate_past_paper_v1('publish',${quote(id)},(v_saved->>'revision')::integer,${quote(found.university_id)}::uuid,${quote(found.course_id)}::uuid,${quote(departments)}::uuid[],${jsonSql(document)});\nselect count(*) into v_after from private.notification_recipients; if v_after<>v_before then raise exception 'Notification recipient count changed'; end if; END $publish$;`;
  dryRun(sql, `${code} top-up`); execute(sql);
  const verified = rowsOf(query(`select b.revision,jsonb_array_length(v.document->'questions') as questions from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where b.id=${quote(id)}`))[0];
  if (Number(verified?.questions) !== next.length) throw new Error(`${code}: top-up question count verification failed`);
}
function publishExplanationBatch(file) {
  const batch = JSON.parse(fs.readFileSync(file, "utf8"));
  const stateFile = file.replace(/\.json$/, ".publish.json"); if (fs.existsSync(stateFile) && JSON.parse(fs.readFileSync(stateFile, "utf8")).published) return false;
  if (!batch.length) { fs.writeFileSync(stateFile, JSON.stringify({ published: true, rows: 0 }) + "\n"); return false; }
  const check = runChecked(process.execPath, [checkExplanations, file]); if (!check.ok) throw new Error(`explanation gate failed: ${check.text}`);
  const rows = [];
  for (const q of batch) if (!q.skip) for (const o of q.options || []) rows.push({ version: q.id, option: o.id, reason: q.reasons[o.id], previous: q.previous?.[o.id] ?? null });
  if (!rows.length) { fs.writeFileSync(stateFile, JSON.stringify({ published: true, rows: 0 }) + "\n"); return false; }
  const vals = rows.map(r => `(${quote(r.version)}::uuid,${quote(r.option)}::uuid,${quote(r.reason)})`).join(",\n");
  const keys = rows.map(r => `(${quote(r.version)}::uuid,${quote(r.option)}::uuid)`).join(",");
  const sql = `DO $publish$ DECLARE v_before bigint; v_after bigint; BEGIN select count(*) into v_before from private.notification_recipients;\ninsert into private.question_option_explanations(question_version_id,option_id,explanation) values ${vals} on conflict(question_version_id,option_id) do update set explanation=excluded.explanation;\nselect count(*) into v_after from private.notification_recipients; if v_after<>v_before then raise exception 'Notification recipient count changed'; end if; END $publish$;`;
  fs.mkdirSync(backups, { recursive: true });
  const backup = rowsOf(query(`select question_version_id::text,option_id::text,explanation from private.question_option_explanations where (question_version_id,option_id) in (${keys})`));
  fs.writeFileSync(path.join(backups, `explanations-${path.basename(file, ".json")}-${Date.now()}.json`), JSON.stringify(backup, null, 2) + "\n");
  const oldByKey = new Map(backup.map(r => [`${r.question_version_id}/${r.option_id}`, r.explanation]));
  fs.writeFileSync(file.replace(/\.json$/, "-undo.sql"), `-- Keep for manual recovery; restores prior rows exactly.\n${rows.map(r => oldByKey.has(`${r.version}/${r.option}`)
    ? `update private.question_option_explanations set explanation=${quote(oldByKey.get(`${r.version}/${r.option}`))} where question_version_id=${quote(r.version)}::uuid and option_id=${quote(r.option)}::uuid;`
    : `delete from private.question_option_explanations where question_version_id=${quote(r.version)}::uuid and option_id=${quote(r.option)}::uuid;`).join("\n")}\n`);
  dryRun(sql, path.basename(file)); execute(sql);
  const count = rowsOf(query(`select count(*)::integer as count from private.question_option_explanations where (question_version_id,option_id) in (${keys})`))[0]?.count;
  if (Number(count) !== rows.length) throw new Error(`${path.basename(file)}: explanation row count verification failed`);
  fs.writeFileSync(stateFile, JSON.stringify({ published: true, rows: rows.length }) + "\n"); return true;
}

export async function publishReady() {
  const schedule = path.join(here, "schedule.csv"), rows = parseCsv(fs.readFileSync(schedule, "utf8")); let failures = 0;
  for (const row of rows.filter(r => r.state === "ready")) {
    try {
      const folder = fs.readdirSync(content).map(n => path.join(content, n)).find(d => fs.statSync(d).isDirectory() && fs.existsSync(path.join(d, "exam-questions.json")) && JSON.parse(fs.readFileSync(path.join(d, "exam-questions.json"), "utf8")).courseCode?.toUpperCase() === row.code.toUpperCase() && (Number(row.lessons) === 0 ? !/topup/.test(path.basename(d)) : /topup/.test(path.basename(d))));
      if (!folder) throw new Error(`${row.code}: ready schedule row has no matching content folder`);
      const kind = fs.existsSync(path.join(folder, "release.sql")) ? "new" : "topup";
      let prior = { mcq: 0, written: 0 };
      if (kind === "topup") {
        const info = rowsOf(query(`select b.id,v.document from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision join public.courses c on c.id=b.course_id where upper(c.code)=upper(${quote(row.code)}) and b.deleted_at is null order by b.published_revision desc limit 1`))[0];
        const live = info?.document ? (typeof info.document === "string" ? JSON.parse(info.document) : info.document) : { questions: [] };
        prior = { mcq: live.questions.filter(q => (q.type || (Array.isArray(q.options) && q.options.length ? "mcq" : "written")) === "mcq").length, written: live.questions.filter(q => (q.type || (Array.isArray(q.options) && q.options.length ? "mcq" : "written")) === "written").length, paperId: info?.id };
      }
      const paper = await verifyCourse(folder, kind, prior.mcq, prior.written);
      if (kind === "new") publishNew(folder, row.code, paper); else publishTopup(folder, row.code, paper, prior.paperId);
      row.state = "published"; saveCsv(rows); logLine(`${row.code}: published; ${paper.questions.length} questions; checks passed`); failures = 0;
    } catch (e) { failures++; throw new Error(`${row.code}: publish failed${failures > 1 ? " (two consecutive failures; stopping runner)" : ""}: ${e.message}`); }
  }
  const expDir = path.join(work, "explanations");
  if (fs.existsSync(expDir)) for (const file of fs.readdirSync(expDir).filter(n => /^batch-\d+-publish\.json$/.test(n)).sort()) {
    try { if (publishExplanationBatch(path.join(expDir, file))) logLine(`${file}: explanations published`); failures = 0; }
    catch (e) { failures++; throw new Error(`${file}: publish failed${failures > 1 ? " (two consecutive failures; stopping runner)" : ""}: ${e.message}`); }
  }
  return true;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) publishReady().catch(e => { console.error(`PUBLISH STOP: ${e.message}`); process.exitCode = 1; });
