import assert from "node:assert/strict";
import test from "node:test";
import { dropRepeats, planLessons, tidyTitle } from "./plan.ts";

const sentence = "Matter is anything that takes up space and has mass in the world around us.";
const body = (count) => Array.from({ length: count }, (_, n) => ({ text: sentence, size: 10, top: 0.2 + (n / count) * 0.6, gap: 0.2 }));
const head = (text, size = 18, top = 0.12) => ({ text, size, top, gap: 1 });
const page = (number, lines, extra = {}) => ({ number, lines, picture: false, figures: [], ...extra });

test("headings divide a file into lessons and keep every word", () => {
  const pages = [page(1, [head("1.1 Atoms"), ...body(25)]), page(2, body(25)), page(3, [head("1.2 Molecules"), ...body(25)]), page(4, [head("1.3 Ions"), ...body(25)])];
  const lessons = planLessons(pages, "Matter");
  assert.deepEqual(lessons.map((lesson) => [lesson.title, lesson.from, lesson.to]), [["Atoms", 1, 2], ["Molecules", 3, 3], ["Ions", 4, 4]]);
  const text = lessons.flatMap((lesson) => lesson.blocks).map((block) => block.text ?? "").join(" ");
  assert.equal(text.split("Matter is anything").length - 1, 100);
});
test("repeated page edges go, real lines stay", () => {
  const pages = [1, 2, 3, 4].map((n) => page(n, [{ text: "CHM 101 Lecture notes", size: 8, top: 0.03 }, ...body(3), { text: String(n), size: 8, top: 0.97 }]));
  assert.ok(dropRepeats(pages).every((item) => item.lines.length === 3));
});
test("picture pages stay pictures and split at their headings", () => {
  const scan = (number, title, top) => page(number, [...(title ? [head(title, 30, top)] : []), ...body(10).map((line) => ({ ...line, size: 15 }))], { picture: true });
  const lessons = planLessons([scan(1, "Cells", 0.1), scan(2), scan(3, "Tissues", 0.6), scan(4)], "Biology");
  assert.deepEqual(lessons.map((lesson) => lesson.title), ["Cells", "Tissues"]);
  assert.deepEqual(lessons.map((lesson) => lesson.blocks.map((block) => block.source)), [["page-1", "page-2", "page-3"], ["page-3", "page-4"]]);
});
test("a file without headings is cut into parts of a fair size", () => {
  const lessons = planLessons(Array.from({ length: 30 }, (_, n) => page(n + 1, [], { picture: true })), "Notes");
  assert.equal(lessons.length, 4);
  assert.equal(lessons[1].title, "Notes (part 2)");
  assert.equal(new Set(lessons.flatMap((lesson) => lesson.blocks.map((block) => block.source))).size, 30);
});
test("bullets become a list and broken words are joined", () => {
  const lines = [{ text: "The parts of an atom are listed here for revi-", size: 10, top: 0.2 }, { text: "sion:", size: 10, top: 0.22 }, { text: "• Protons are", size: 10, top: 0.24 }, { text: "positive", size: 10, top: 0.26 }, { text: "• Electrons", size: 10, top: 0.28 }];
  const [lesson] = planLessons([page(1, lines)], "Atoms");
  assert.deepEqual(lesson.blocks, [{ type: "paragraph", text: "The parts of an atom are listed here for revision:" }, { type: "list", items: ["Protons are positive", "Electrons"] }]);
});
test("titles lose their numbers and shouting", () => {
  assert.equal(tidyTitle("CHAPTER 2: ATOMIC STRUCTURE"), "Atomic structure");
  assert.equal(tidyTitle("2.1 Early Ideas"), "Early Ideas");
  assert.equal(tidyTitle("The 3 states"), "The 3 states");
});

test("long paragraphs are divided without losing a word", () => {
  const text = 'They were called atomos, a term for “indivisible.” They moved (see Fig. 2.1). Was it 3.5 g? "Yes!" he said... '.repeat(12).trim();
  const [lesson] = planLessons([page(1, [{ text, size: 10, gap: 1, top: 0.5 }])], "Atoms");
  assert.ok(lesson.blocks.length > 1);
  assert.equal(lesson.blocks.map((block) => block.text).join(" "), text);
});
