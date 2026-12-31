import assert from "node:assert/strict";
import test from "node:test";
import { GENERAL_SWIPE, makeCoursePlay, swipeStatements } from "./course-play";
import type { HuntLesson } from "./word-hunt";

const lesson: HuntLesson = {
  title: "Networks", blocks: [
    { type: "checkpoint", question: "Which device forwards packets?", options: ["A router", "A monitor"], correct_index: 0, explanation: "Routers forward packets between networks." },
    { type: "checkpoint", question: "What does LAN stand for?", options: ["Local area network", "Large access number"], correct_index: 0, explanation: "LAN means local area network." },
    { type: "checkpoint", question: "Which protocol resolves domain names?", options: ["DNS", "HTTP"], correct_index: 0, explanation: "DNS maps domain names to IP addresses." },
    { type: "checkpoint", question: "Which is the correct answer?", options: ["All of the above", "A router"], correct_index: 1, explanation: "A router forwards packets." },
    { type: "checkpoint", question: "Which options are correct?", options: ["A and C", "DNS"], correct_index: 1, explanation: "DNS resolves domain names." },
  ],
};

test("course swipe builder makes one card per clear checkpoint, never the same question twice", () => {
  const cards = swipeStatements([lesson, lesson]);
  assert.equal(cards.length, 3);
  assert.deepEqual(cards.map(card => card.answer), [true, false, true]);
  assert.deepEqual([cards[0]!.text, cards[0]!.shown], ["Which device forwards packets?", "A router"]);
  assert.equal(cards[1]!.shown, "Large access number");
  assert.ok(cards.every(card => card.explanation.startsWith("Answer: ")));
});

test("negative and choose-from-the-list questions make no card", () => {
  const unclear: HuntLesson = { title: "Unclear", blocks: ["Which of these is a router?", "Which device does not forward packets?", "A packet is sent by a ____."].map(question => (
    { type: "checkpoint" as const, question, options: ["A router", "A monitor"], correct_index: 0, explanation: "Routers forward packets between networks." })) };
  assert.equal(swipeStatements([unclear]).length, 0);
});

test("General has thirty balanced hand-checked cards across five subjects", () => {
  assert.equal(GENERAL_SWIPE.length, 30);
  assert.equal(GENERAL_SWIPE.filter(card => card.answer).length, 15);
  assert.equal(GENERAL_SWIPE.filter(card => !card.answer).length, 15);
  assert.deepEqual(new Set(GENERAL_SWIPE.map(card => card.lesson)), new Set(["Computing", "Science", "Mathematics", "English", "Nigeria"]));
  assert.ok(GENERAL_SWIPE.filter(card => !card.answer).every(card => card.explanation.length > 12));
});

test("course play exposes only its own generated swipe cards", () => {
  assert.equal(makeCoursePlay("course-1", [lesson]).swipe.length, 3);
  assert.equal(new Set(GENERAL_SWIPE.map(card => card.text)).size, GENERAL_SWIPE.length);
});
