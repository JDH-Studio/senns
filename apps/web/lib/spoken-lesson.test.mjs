import assert from "node:assert/strict";
import test from "node:test";
import { bestVoice, spokenFormula, spokenLesson, spokenText } from "./spoken-lesson.ts";

test("maths is said in words", () => {
  assert.equal(spokenText("\\(x^2 + 3 = \\frac{a}{b}\\)"), "x squared plus 3 equals a over b");
  assert.equal(spokenText("Area is $\\pi r^2$, so 2 \\times 3 = 6."), "Area is pi r squared, so 2 times 3 equals 6.");
  assert.equal(spokenText("A well-known co-worker"), "A well-known co-worker");
});
test("long text is cut into short pieces and nothing is lost", () => {
  const text = Array.from({ length: 30 }, (_, n) => `This is sentence number ${n} of a long lesson, with a few more words in it`).join(". ") + ".";
  const parts = spokenLesson("Title", [{ blocks: [{ type: "paragraph", text }] }]).slice(1);
  assert.ok(parts.length > 5 && parts.every((part) => part.text.length <= 220));
  assert.equal(parts.map((part) => part.text).join(" "), text);
});
test("decimal numbers stay together and pages are kept", () => {
  const parts = spokenLesson("T", [{ blocks: [{ type: "paragraph", text: "It is 2.5 metres long." }] }, { blocks: [{ type: "list", items: ["One", "Two"] }] }]);
  assert.deepEqual(parts.map(({ page, text }) => ({ page, text })), [{ page: 0, text: "T." }, { page: 0, text: "It is 2.5 metres long." }, { page: 1, text: "One." }, { page: 1, text: "Two." }]);
});
test("nested roots, functions and Greek letters are not lost", () => {
  assert.equal(spokenFormula("R=\\sqrt{A^{2}+B^{2}},\\qquad \\tan\\theta=\\frac{B}{A}"), "R equals the square root of A squared plus B squared, tan theta equals B over A");
  assert.equal(spokenFormula("p=\\rho g h"), "p equals rho g h");
});
test("a formula is said before its note", () => {
  const parts = spokenLesson("T", [{ blocks: [{ type: "equation", expression: "c=\\frac{n}{V}", reading: "V in litres." }] }]);
  assert.deepEqual(parts.slice(1).map((part) => part.text).join(" "), "c equals n over V. V in litres.");
});
test("the better voice wins, and novelty voices are never used", () => {
  const voices = [{ name: "Zarvox", lang: "en-US" }, { name: "Daniel (compact)", lang: "en-GB" }, { name: "Google UK English Female", lang: "en-GB" }, { name: "Ezinne Online (Natural)", lang: "en-NG" }, { name: "Amelie Premium", lang: "fr-FR" }];
  assert.equal(bestVoice(voices).name, "Ezinne Online (Natural)");
  assert.equal(bestVoice(voices.slice(0, 3)).name, "Google UK English Female");
  assert.equal(bestVoice(voices.slice(0, 1)), null);
});
