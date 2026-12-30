import assert from "node:assert/strict";
import test from "node:test";
import { buildBugHunt, buildCodeOrder, buildCrossword, buildSortIt, courseArcade, GENERAL_ARCADE_LESSON } from "./arcade-play";
import type { HuntLesson } from "./word-hunt";

const lesson: HuntLesson = { title: "Devices", blocks: [
  { type: "list", ordered: true, items: ["Switch on the device", "Open the settings menu", "Choose save"] },
  { type: "heading", text: "Input devices" }, { type: "list", items: ["Keyboard", "Mouse"] },
  { type: "heading", text: "Output devices" }, { type: "list", items: ["Monitor", "Speaker"] },
], flashcards: [
  { front: "Keyboard", back: "A device used to enter text and commands into a computer." },
  { front: "Monitor", back: "A screen that displays visual output from a computer." },
  { front: "Mouse", back: "A pointing device used to move a cursor and select items." },
  { front: "Speaker", back: "A device that converts audio signals into sound." },
  { front: "Printer", back: "A device that produces a paper copy of digital content." },
] };

test("code order uses explicit sequences and has unique shuffled steps", () => {
  const puzzles = buildCodeOrder([lesson]);
  assert.equal(puzzles.length, 1);
  assert.deepEqual(puzzles[0]!.steps, ["Switch on the device", "Open the settings menu", "Choose save"]);
  assert.deepEqual(new Set(puzzles[0]!.shuffled), new Set(puzzles[0]!.steps));
  assert.notDeepEqual(puzzles[0]!.shuffled, puzzles[0]!.steps);
});

test("Sort it only uses two explicitly headed categories", () => {
  const puzzle = buildSortIt([lesson])[0]!;
  assert.deepEqual(puzzle.buckets.map(bucket => bucket.name), ["Input devices", "Output devices"]);
  assert.equal(new Set(puzzle.buckets.flatMap(bucket => bucket.items)).size, 4);
});

test("course bug choices stay in the same lesson and include the full false term", () => {
  const bugs = buildBugHunt([lesson]).filter(item => item.lesson === "Devices");
  assert.ok(bugs.length > 0);
  for (const bug of bugs) {
    assert.ok(bug.text.includes(bug.wrong));
    assert.notEqual(bug.text, bug.correctText);
    assert.ok(bug.explanation.includes(bug.correctText.split(" means ")[0]!));
  }
});

test("General fallback contains reviewed, varied puzzle sets", () => {
  const deck = courseArcade([GENERAL_ARCADE_LESSON]);
  assert.ok(deck.codeOrder.length >= 10);
  assert.ok(deck.sortIt.length >= 8);
  const bugs = deck.bugHunt;
  assert.ok(bugs.length >= 20);
  assert.ok(bugs.some(bug => bug.kind === "code"));
  assert.ok(bugs.some(bug => bug.wrong === "Mouse" && bug.correctText.startsWith("Keyboard means")));
  assert.ok(bugs.some(bug => bug.wrong === "scroe" || bug.text.includes("scroe")));

  const terms = GENERAL_ARCADE_LESSON.flashcards!.map(card => ({ term: card.front, meaning: card.back, lesson: "General" }));
  assert.ok(terms.length >= 30);
  assert.ok(new Set(terms.map(term => term.term.toLowerCase())).size >= 30);
  for (const term of terms) {
    const answer = term.term.toUpperCase().replace(/[^A-Z]/g, "");
    assert.ok(!new RegExp(`(^|[^A-Z])${answer}([^A-Z]|$)`).test(term.meaning.toUpperCase()), `${term.term} leaks into its clue`);
  }
  const crossword = buildCrossword(terms);
  assert.ok(crossword);
  assert.ok(crossword.entries.length >= 5 && crossword.entries.length <= 8);
  assert.equal(new Set(crossword.entries.map(entry => entry.answer)).size, crossword.entries.length);
});

test("General definitions are balanced by category and code puzzles have a single correction", () => {
  const bugs = buildBugHunt([GENERAL_ARCADE_LESSON]);
  const definitions = bugs.filter(item => item.kind === "definition");
  assert.ok(definitions.length >= 18);
  assert.ok(new Set(definitions.map(item => item.wrong)).size >= 15);
  for (const bug of bugs.filter(item => item.kind === "code")) {
    assert.ok(bug.lines && bug.correctLines);
    assert.equal(bug.lines.length, bug.correctLines.length);
    assert.equal(bug.lines.filter((line, index) => line !== bug.correctLines![index]).length, 1);
  }
});
