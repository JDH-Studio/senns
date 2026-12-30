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

test("course swipe builder makes balanced true and false cards from each safe checkpoint", () => {
  const cards = swipeStatements([lesson]);
  assert.equal(cards.length, 6);
  assert.equal(cards.filter(card => card.answer).length, 3);
  assert.equal(cards.filter(card => !card.answer).length, 3);
  assert.equal(cards[0]!.text, "Which device forwards packets?\nAnswer: A router.");
  assert.match(cards[1]!.explanation, /Correct answer: A router/);
  assert.ok(cards.every(card => card.lesson === "Networks"));
  assert.ok(cards.every(card => !/all of the above|A and C/i.test(card.text)));
});

test("General has thirty balanced hand-checked cards across five subjects", () => {
  assert.equal(GENERAL_SWIPE.length, 30);
  assert.equal(GENERAL_SWIPE.filter(card => card.answer).length, 15);
  assert.equal(GENERAL_SWIPE.filter(card => !card.answer).length, 15);
  assert.deepEqual(new Set(GENERAL_SWIPE.map(card => card.lesson)), new Set(["Computing", "Science", "Mathematics", "English", "Nigeria"]));
  assert.ok(GENERAL_SWIPE.filter(card => !card.answer).every(card => card.explanation.length > 12));
});

test("course play exposes only its own generated swipe cards", () => {
  assert.equal(makeCoursePlay("course-1", [lesson]).swipe.length, 6);
  assert.equal(new Set(GENERAL_SWIPE.map(card => card.text)).size, GENERAL_SWIPE.length);
});
