// Word hunt from a student's own courses: fair clues, solvable puzzles, and the database's rules.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createEditorialTestDatabase } from "./lib/editorial-test-db.mjs";
import { courseQuestions, makePairs, pairTerms } from "../packages/core/src/course-play.ts";
import { replayPuzzle } from "../packages/core/src/play.ts";
import { ayoHint, ayoLegal, ayoPlay, ayoReply, ayoStart } from "../packages/core/src/play-board.ts";
import { createPlayGameLevels } from "./play-game-levels.mjs";
import { huntWords, makeHunts } from "../packages/core/src/word-hunt.ts";
const common = new Set(/\("([a-z ]+)"\)/.exec(fs.readFileSync("apps/web/lib/common-words.ts", "utf8"))[1].split(" "));
let checks = 0; const ok = (value, message) => { assert.ok(value, message); checks++; };
const refused = async (promise, code) => { await assert.rejects(promise, error => error.message === code); checks++; };

const content = JSON.parse(fs.readFileSync("supabase/content/bio-101-chapters-1-7-lessons-20261031.json", "utf8"));
const list = Array.isArray(content) ? content : content.lessons ?? Object.values(content).find(Array.isArray);
const lessons = list.map(l => ({ title: l.title, module: l.module_title ?? l.module, blocks: l.blocks }));
const words = huntWords(lessons, common);
ok(words.length > 30, `${words.length} words`);
ok(new Set(words.map(w => w.word)).size === words.length, "no word twice");
const levels = makeHunts("c", lessons, common);
assert.deepEqual(levels, makeHunts("c", lessons, common)); checks++;
for (const level of levels) level.paths.forEach((path, i) => {
  const word = path.map(cell => String.fromCharCode(65 + level.cells[cell])).join("");
  const item = words.find(w => w.word === word);
  ok(item && item.clue === level.extra.clues[i], `${word} matches its clue`);
  ok(!new RegExp(`\\b${word}\\b`, "i").test(item.clue), `${word} is not in its own clue`);
});
ok(makeHunts("c", lessons.slice(0, 0), common).length === 0, "no lessons, no puzzle");
const more = huntWords([...lessons, { title: "Osmosis", blocks: [{ type: "paragraph", text: "Osmosis is the movement of water across a membrane." }] }], common);
ok(more.some(w => w.word === "OSMOSIS"), "a new lesson adds its words");

// Pairs: a term and its own meaning, never two cards that could swap.
const terms = pairTerms(lessons);
ok(terms.length >= 12, `${terms.length} terms`);
ok(new Set(terms.map(t => t.term.toLowerCase())).size === terms.length && new Set(terms.map(t => t.meaning.toLowerCase())).size === terms.length, "every card is different");
for (const t of terms) ok(!t.meaning.toLowerCase().includes(t.term.toLowerCase()), `${t.term} is not in its own meaning`);
const pairs = makePairs("c", lessons);
assert.deepEqual(pairs, makePairs("c", lessons)); checks++;
ok(pairs.length >= 2 && makePairs("c", lessons.slice(0, 0)).length === 0, "levels only when there are lessons");
for (const level of pairs) {
  const moves = level.extra.terms.flatMap(at => [at, level.cells.findIndex((value, i) => i !== at && value === level.cells[at])]);
  for (let i = 0; i < moves.length; i += 2) ok(terms.some(t => t.term === level.extra.cards[moves[i]] && t.meaning === level.extra.cards[moves[i + 1]]), "a matched pair belongs together");
  ok(replayPuzzle(level, moves).complete, "the level can be finished");
}
// Questions: the marked answer is the lesson's own.
const questions = courseQuestions(lessons);
ok(questions.length > 10, `${questions.length} questions`);
for (const q of questions) ok(lessons.some(l => l.blocks.some(b => b.type === "checkpoint" && b.question === q.prompt && b.options[b.correct_index] === q.options[q.correct])) || terms.some(t => t.term === q.options[q.correct] && q.prompt.endsWith(t.meaning)), q.prompt);
for (const level of createPlayGameLevels().filter(l => l.game === "ayo")) {
  let state = ayoStart(level);
  while (!state.over) {
    const move = state.turn ? ayoReply(state, level.extra.depth, level.extra.slip) : ayoHint(state);
    if (!state.turn) assert.ok(ayoLegal(state).includes(move));
    state = ayoPlay(state, move);
  }
  ok(state.stores[0] > state.stores[1], `${level.id}: following the hints wins`);
}

const { db, login, rpc } = await createEditorialTestDatabase();
try {
  const owner = async (sql, args = []) => { await db.exec("reset role"); return (await db.query(sql, args)).rows; };
  const [offering] = await owner("select o.id,o.course_id from public.course_offerings o join public.courses c on c.id=o.course_id where o.status='published' and c.code='AUE-GST 201' limit 1");
  const student = randomUUID(), other = randomUUID();
  for (const id of [student, other]) await owner("insert into auth.users(id,email_confirmed_at,email,raw_user_meta_data) values($1,now(),$2,$3)", [id, `${id}@test.invalid`, JSON.stringify({ display_name: "Ada Obi", terms_accepted: true, terms_version: "2026-10-19-draft-1", privacy_version: "2026-10-19-draft-1", age_declaration: "adult" })]);
  await db.exec("reset role; set session_replication_role=replica");
  await db.query("update public.lesson_versions v set status='published',published_at=now(),reviewed_by=$2,source_reference=coalesce(source_reference,'Test') from public.lessons l where l.id=v.lesson_id and l.course_id=$1 and v.version=(select max(version) from public.lesson_versions x where x.lesson_id=l.id)", [offering.course_id, student]);
  await db.query("insert into public.enrollments(user_id,offering_id) values($1,$2)", [student, offering.id]);
  await db.exec("set session_replication_role=origin");
  const xp = async () => Number((await owner("select coalesce(sum(amount),0) n from public.points_ledger where user_id=$1 and source_type='puzzle'", [student]))[0].n);
  await login(student);
  const courses = await rpc("get_word_hunt_courses_v1");
  ok(courses.length === 1 && courses[0].id === offering.course_id && courses[0].lessons > 0, "only the student's own course");
  ok((await rpc("get_word_hunt_lessons_v1", [offering.course_id])).length === courses[0].lessons, "all its lessons");
  const run = randomUUID();
  assert.deepEqual((await rpc("finish_word_hunt_v1", [run, offering.course_id, 1])).cleared, [1]); checks++;
  await rpc("finish_word_hunt_v1", [run, offering.course_id, 1]);
  ok(await xp() === 10, "XP once"); await login(student);
  await rpc("finish_word_hunt_v1", [randomUUID(), offering.course_id, 1]);
  ok(await xp() === 10, "no XP for playing the level again"); await login(student);
  assert.deepEqual((await rpc("get_word_hunt_courses_v1"))[0].cleared, [1]); checks++;
  const pairRun = randomUUID();
  assert.deepEqual((await rpc("finish_course_pairs_v1", [pairRun, offering.course_id, 1])).cleared, [1]); checks++;
  await rpc("finish_course_pairs_v1", [pairRun, offering.course_id, 1]);
  ok(await xp() === 20, "XP once for Pairs"); await login(student);
  const both = (await rpc("get_word_hunt_courses_v1"))[0];
  assert.deepEqual([both.cleared, both.pairs_cleared], [[1], [1]]); checks++;
  for (const level of [0, 41, null]) await refused(rpc("finish_course_pairs_v1", [randomUUID(), offering.course_id, level]), "VALIDATION_FAILED");
  for (const round of [0, 41, null]) await refused(rpc("finish_word_hunt_v1", [randomUUID(), offering.course_id, round]), "VALIDATION_FAILED");
  await login(other);
  ok((await rpc("get_word_hunt_courses_v1")).length === 0, "nobody else's courses");
  await refused(rpc("get_word_hunt_lessons_v1", [offering.course_id]), "NOT_ENROLLED");
  await refused(rpc("finish_word_hunt_v1", [randomUUID(), offering.course_id, 1]), "NOT_ENROLLED");
  await refused(rpc("finish_course_pairs_v1", [randomUUID(), offering.course_id, 1]), "NOT_ENROLLED");
  await db.exec("reset role");
  for (const f of ["finish_course_pairs_v1(uuid,uuid,integer)", "get_word_hunt_courses_v1()", "get_word_hunt_lessons_v1(uuid)", "finish_word_hunt_v1(uuid,uuid,integer)"]) ok(!(await owner(`select has_function_privilege('anon','public.${f}','execute') x`))[0].x, `${f} needs an account`);
  console.log(`Games from courses: ${checks} checks passed.`);
} finally { await db.close(); }
