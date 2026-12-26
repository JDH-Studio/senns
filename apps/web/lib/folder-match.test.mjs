import assert from "node:assert/strict";
import test from "node:test";
import { courseKey, groupByCourse, looksCaptured, matchCourse, readFileName, titlesAgree } from "./folder-match.ts";

const courses = [
  { id: "1", code: "CHM 101", title: "General Chemistry I" },
  { id: "2", code: "CHM 107", title: "General Practical Chemistry I" },
  { id: "3", code: "AUE-GST 101", title: "Use of English" },
  { id: "4", code: "GST 101", title: "Library Skills" },
  { id: "5", code: "MTH 102", title: "Elementary Mathematics II" },
];
const pick = (path) => ({ file: path, name: path.split("/").at(-1), path, bytes: 10 });

test("codes are read however they are written", () => {
  for (const text of ["CHM 101 General", "chm101", "CHM_101", "CHM-101 x"]) assert.equal(courseKey(text), "CHM101");
  assert.equal(courseKey("AUE-CSC 202"), "CSC202");
  assert.equal(courseKey("Lecture notes 2026"), null);
});
test("only an agreeing code and title is sure", () => {
  assert.equal(matchCourse("CHM 101 General Chemistry I", courses).confidence, "sure");
  assert.equal(matchCourse("CHM 107 Organic Synthesis", courses).confidence, "check");
  assert.equal(matchCourse("CHM 101", courses).confidence, "check");
  assert.equal(matchCourse("ZOO 101 Animals", courses).confidence, "none");
  assert.equal(matchCourse("MTH 102 Elementary Mathematics I", courses).confidence, "check");
});
test("a shared code is settled by the title or left to a person", () => {
  assert.equal(matchCourse("GST 101 Use of English", courses).course.id, "3");
  const unclear = matchCourse("GST 101 Something", courses);
  assert.deepEqual([unclear.confidence, unclear.course], ["check", null]);
});
test("titles", () => {
  assert.ok(titlesAgree("Introduction to Computer Science", "Computer Science"));
  assert.ok(!titlesAgree("Physics I", "Physics II"));
});
test("file names give the topic and its place", () => {
  assert.deepEqual(readFileName("03 Atomic_structure.pdf"), { topic: "Atomic structure", order: 3 });
  assert.deepEqual(readFileName("Bonding.pdf"), { topic: "Bonding", order: 999 });
  assert.deepEqual(readFileName("2026.pdf"), { topic: "2026", order: 999 });
});
test("files group under the nearest course folder, in order", () => {
  const groups = groupByCourse(["All/John/CHM 101 General Chemistry I/02 Bonds.pdf", "All/John/CHM 101 General Chemistry I/01 Atoms.pdf",
    "All/John/CHM 101 General Chemistry I/week 2/03 Moles.pdf", "All/misc/readme.pdf", "All/CHM 107 slides.pdf"].map(pick), courses);
  const chemistry = groups.find((group) => group.label.startsWith("CHM 101"));
  assert.deepEqual(chemistry.files.map((file) => file.topic), ["Atoms", "Bonds", "Moles"]);
  assert.equal(groups.find((group) => group.label === "misc").match.confidence, "none");
  assert.equal(groups.find((group) => group.label === "CHM 107 slides").match.confidence, "check");
});
test("two folders for one course are both checked by a person", () => {
  const groups = groupByCourse(["A/CHM 107 General Practical Chemistry I/a.pdf", "B/CHM 107 Practical Chemistry I/b.pdf"].map(pick), courses);
  assert.deepEqual(groups.map((group) => group.match.confidence), ["check", "check"]);
});
test("captured folders are recognised", () => {
  assert.ok(looksCaptured(["Senns capture/John/CHM 101/01.pdf"]));
  assert.ok(!looksCaptured(["Lecturer notes/CHM 101/01.pdf"]));
});
