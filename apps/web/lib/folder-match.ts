/**
 * Decides which course a picked file belongs to, from its folder and file names.
 * Folders are named like "CHM 101 General Chemistry I", with files like "03 Atomic structure.pdf" inside.
 */
import { titleFromFileName } from "./folder-lessons/titles.ts";

export type MatchCourse = { id: string; code: string; title: string };
export type FolderMatch = {
  /** sure: code and title agree. check: a person must confirm it. none: no course was found. */
  confidence: "sure" | "check" | "none";
  course: MatchCourse | null;
  reason: string;
};
export type PickedFile<F> = { file: F; name: string; path: string; bytes: number };
export type CourseGroup<F> = { key: string; label: string; match: FolderMatch; files: (PickedFile<F> & { topic: string; order: number })[] };

const CODE = /(?:^|[^A-Za-z0-9])((?:AUE[\s-]*)?[A-Za-z]{2,4})[\s_-]*(\d{3,4})(?!\d)/;
const FILLER = new Set(["and", "the", "of", "to", "in", "for", "a", "an", "with", "on", "introduction", "introductory", "general"]);
const NUMERALS: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4", v: "5" };

/** "AUE-CSC 202", "csc202" and "CSC_202" are one code. The university's own prefix is optional in folder names. */
export function courseKey(text: string): string | null {
  const found = CODE.exec(text);
  return found ? found[1]!.toUpperCase().replace(/^AUE[\s-]*(?=[A-Z])/, "") + found[2] : null;
}

function words(title: string): string[] {
  return title.toLowerCase().replace(/&/g, " and ").split(/[^a-z0-9]+/).filter(Boolean).map((word) => NUMERALS[word] ?? word);
}

/** Share of the shorter title's words that the other title also has. Differing part numbers (I, II) never agree. */
export function titlesAgree(a: string, b: string): boolean {
  const [left, right] = [words(a), words(b)];
  const numbers = (list: string[]) => list.filter((word) => /^\d+$/.test(word)).join(" ");
  if (numbers(left) !== numbers(right)) return false;
  const pick = (list: string[]) => new Set(list.filter((word) => !FILLER.has(word) && !/^\d+$/.test(word)));
  const [x, y] = [pick(left), pick(right)];
  if (!x.size || !y.size) return left.join(" ") === right.join(" ");
  const same = [...x].filter((word) => y.has(word)).length;
  return same / Math.min(x.size, y.size) >= 0.75 && same / Math.max(x.size, y.size) >= 0.5;
}

export function matchCourse(folderName: string, courses: readonly MatchCourse[]): FolderMatch {
  const key = courseKey(folderName);
  if (!key) return { confidence: "none", course: null, reason: "No course code in the folder name." };
  const found = courses.filter((course) => courseKey(course.code) === key);
  if (!found.length) return { confidence: "none", course: null, reason: "No course in Senns has this code." };
  const code = CODE.exec(folderName)!;
  const title = folderName.slice(code.index + code[0].length).trim();
  const agreeing = title ? found.filter((course) => titlesAgree(title, course.title)) : [];
  if (agreeing.length === 1) return { confidence: "sure", course: agreeing[0]!, reason: "The code and the title both match." };
  if (found.length > 1) return { confidence: "check", course: null, reason: "More than one course has this code." };
  return {
    confidence: "check", course: found[0]!,
    reason: title ? "The code matches but the title is different." : "The folder has only a code, so please check the course.",
  };
}

/** "03 Atomic_structure.pdf" becomes topic "Atomic structure" in place 3. The topic is empty when the name says nothing. */
export function readFileName(name: string): { topic: string; order: number } {
  const place = /^(?:[A-Za-z]{2,4}[\s_-]*\d{3,4}[\s_-]+)?(\d{1,3})(?:[\s_.)-]+)(?=[^\d\s_.)-])/.exec(name);
  return { topic: titleFromFileName(name), order: place ? Number(place[1]) : 999 };
}

/** Puts files together by the closest folder that names a course. A loose file is judged by its own name. */
export function groupByCourse<F>(files: readonly PickedFile<F>[], courses: readonly MatchCourse[]): CourseGroup<F>[] {
  const groups = new Map<string, CourseGroup<F>>();
  for (const picked of files) {
    const folders = picked.path.split("/").slice(0, -1);
    let depth = folders.length;
    while (depth > 0 && !courseKey(folders[depth - 1]!)) depth -= 1;
    const loose = depth === 0 && courseKey(picked.name);
    const key = depth > 0 ? folders.slice(0, depth).join("/") : loose ? `file:${loose}` : folders.join("/") || "Files";
    const label = depth > 0 ? folders[depth - 1]! : loose ? picked.name.replace(/\.[^.]+$/, "").replace(/_+/g, " ") : folders.at(-1) ?? "Files";
    let group = groups.get(key);
    if (!group) {
      // A file name holds a topic, not the course title, so a match on it alone is always checked by a person.
      const match = matchCourse(label, courses);
      groups.set(key, group = { key, label, files: [], match: loose && match.confidence === "sure" ? { ...match, confidence: "check", reason: "Matched from the file name only." } : match });
    }
    group.files.push({ ...picked, ...readFileName(picked.name) });
  }
  const list = [...groups.values()];
  // Two different folders pointing at one course may be two courses that share a code.
  const sure = list.filter((group) => group.match.confidence === "sure");
  for (const group of list) {
    if (sure.includes(group) && sure.some((other) => other.match.course?.id === group.match.course?.id && other.label !== group.label)) {
      group.match = { ...group.match, confidence: "check", reason: "Another folder here also matches this course." };
    }
    group.files.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  }
  return list.sort((a, b) => a.label.localeCompare(b.label));
}

/** The app's own captures and anything named after Cubbes need Cubbes' written permission first. */
export function looksCaptured(paths: readonly string[]): boolean {
  return paths.some((path) => /cubbes|senns[\s_-]*capture|scholau[\s_-]*capture/i.test(path));
}
