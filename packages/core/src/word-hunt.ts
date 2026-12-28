import type { LessonBlock } from "./domain";
import { COURSE_HUNT, type PuzzleLevel } from "./play";

/**
 * Word hunts made from a course's own published lessons. Nothing is generated or guessed: a clue is
 * a sentence from the lesson with the word left out, or a lesson checkpoint with a one-word answer.
 * The same lessons always give the same puzzles, and new lessons add to them.
 */
export interface HuntLesson { title: string; module?: string; blocks: LessonBlock[]; flashcards?: { front: string; back: string }[] }
/** A course the student takes, with the rounds they have finished. */
export interface HuntCourse { id: string; code: string; title: string; lessons: number; cleared: number[]; pairs_cleared?: number[] }
export interface HuntWord { word: string; clue: string }

export const HUNT_WORDS = 6;
export const HUNT_MIN_WORDS = 4;
export const HUNT_MAX_ROUNDS = 40;
const BLANK = "_____";

// Words about the lesson itself, or too vague to be an answer.
export const VAGUE = new Set(("about above after again also another answer answers because before below chapter chapters class clear common compare correct course courses different each every example examples exam exams explain "
  + "fact facts figure final find first focus following former formula general given gives good group handout important item items kind kinds known latter learn lecture lectures lecturer less lesson lessons list main many mark marks meaning means method "
  + "module more most name named need next note notes number numbers often only option options other others part parts person people place point points practice problem problems purpose question questions reason result results right same second section "
  + "sentence several show shows similar simple single some something source sources standard statement statements step steps student students study summary table teacher term terms text their them then there these they thing things third this those three through thus "
  + "topic topics total true type types unit used uses using value values very well what when where which while whose with within without word words work wrong your false therefore however hence whereas usually generally always never "
  + "check paper tool tools work works minus aloud ground stage letters bring keep basic access side rule rules case cases start begin early later modern possible likely certain known call calls called form forms field size agreed bola tunde chidi amina ngozi emeka musa john mary").split(" "));
const LINK = "is|are|means|refers to|describes|studies|contains|consists of|occurs|measures|stores|converts|produces|controls|connects|compares|combines|carries|carry|store|measure|contain|convert|control|produce";
const DEFINITION = new RegExp(`^(?:An?|The)?\\s*([A-Za-z]{4,9}) (?:${LINK})\\b`);
const RUDE = /FUCK|SHIT|CUNT|DICK|COCK|TITS|PUSS|SLUT|RAPE|NUDE|ANUS|NIGG|WHORE|OLODO|MUMU|YANSH/;

export const stem = (word: string) => word.toLowerCase().replace(/(?:ies|y)$/, "i").replace(/(?:es|s|e)$/, "");

export function sentencesOf(lesson: HuntLesson): string[] {
  const texts: string[] = [];
  for (const block of lesson.blocks ?? []) {
    if (block.type === "paragraph") texts.push(block.text);
    else if (block.type === "callout" && block.tone !== "example") texts.push(block.text);
    else if (block.type === "list") texts.push(...block.items);
  }
  for (const card of lesson.flashcards ?? []) texts.push(card.back);
  return texts.filter(text => typeof text === "string").flatMap(text => text.replace(/\*\*|__/g, "").split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)).map(text => text.replace(/^[-•*\d.)\s]+/, "").replace(/\s+/g, " ").trim());
}

/** Stands alone as a clue: one plain sentence, no symbols, and nothing that points at text around it. */
function readsAlone(text: string): boolean {
  return text.length >= 28 && text.length <= 120 && /^[A-Z]/.test(text) && /[A-Za-z)][.!]?$/.test(text)
    && !/[\\$`=<>{}[\]|^_~≤≥≈∈∀∃∑√×÷]|https?:|\d{3,}|…/.test(text)
    && !/^(?:This|That|These|Those|It|They|He|She|We|You|Its|Their|Here|There|Then|Thus|So|But|And|Or|However|Therefore|Hence|Also|Both|Such|Another|Other|Next|Finally|For example|For instance|In this|Similarly|Use|Do not|Remember|Note|Explain|Describe|Write|List|State|Read|Check|Choose|Start|Avoid|Never|Always|Compare|Identify|Define|Keep|Separate|Count|Try|Connect|Convert|Before|After|Rewrite|Give|Recogni[sz]e|Track|Reduce|Distinguish|Ask|Identifying|Record|Find|Add|Take|Look|Think|Consider|Apply|Calculate|Draw|Learn|Study|Set|Put|Let|If|When|To|For|In|Using|Attempting|Only|Each|Exactly|Because|Later|Although|Now|One|His|Her|Our|Your|My|Not|Track|Multiply|Divide|Subtract|Simplify|Solve)\b/.test(text)
    && !/\w\(|\b[A-Z]\d|incorrect|\b[A-Z]:|[;:]/.test(text)
    && !/\b(?:above|below|this (?:lesson|course|chapter|topic|section|handout|lecture|example)|the (?:lesson|handout|lecture|chapter|course|source|note|notes|example|question|slides?))\b/i.test(text);
}

function blank(text: string, word: string): string | null {
  const same = stem(word);
  const hits = [...text.matchAll(/[A-Za-z]+/g)].filter(hit => stem(hit[0]) === same);
  if (hits.length !== 1 || hits[0]![0].toLowerCase() !== word) return null;
  const at = hits[0]!.index;
  if (/[-'’/]/.test(text[at - 1] ?? "") || /[-'’/]/.test(text[at + word.length] ?? "")) return null;
  return `${text.slice(0, at)}${BLANK}${text.slice(at + word.length)}`.replace(/\.$/, "");
}

export function huntWords(lessons: HuntLesson[], commonWords: ReadonlySet<string>): HuntWord[] {
  const seen = new Map<string, number>();
  const perLesson = lessons.map(lesson => sentencesOf(lesson));
  for (const sentence of perLesson.flat()) for (const key of new Set((sentence.match(/[A-Za-z]{4,}/g) ?? []).map(stem))) seen.set(key, (seen.get(key) ?? 0) + 1);

  type Choice = HuntWord & { score: number; lesson: number; order: number; text: string };
  const best = new Map<string, Choice>();
  const offer = (choice: Choice) => {
    const now = best.get(stem(choice.word));
    if (!now || choice.score > now.score) best.set(stem(choice.word), choice);
  };
  let order = 0;
  lessons.forEach((lesson, index) => {
    const titleWords = new Set((`${lesson.title} ${lesson.module ?? ""} ${(lesson.flashcards ?? []).map(card => card.front).join(" ")}`.match(/[A-Za-z]{4,9}/g) ?? []).map(stem));
    for (const block of lesson.blocks ?? []) {
      if (block.type !== "checkpoint") continue;
      const word = /^(?:an? |the )?([a-z]{4,9})\.?$/i.exec((block.options?.[block.correct_index] ?? "").trim())?.[1]?.toLowerCase();
      const text = (block.question ?? "").replace(/\s+/g, " ").trim();
      if (!word || VAGUE.has(word) || text.length < 15 || text.length > 120 || /[\\$`=^{}<>∈∀∃"“]|\b(?:following|above|below|these)\b/i.test(text) || (text.match(/[A-Za-z]+/g) ?? []).some(other => stem(other) === stem(word))) continue;
      offer({ word, clue: text.replace(/_{2,}|\.{4,}|…+/g, BLANK), score: 300, lesson: index, order: order++, text });
    }
    for (const text of perLesson[index]!) {
      if (!readsAlone(text)) continue;
      const defined = DEFINITION.exec(text)?.[1]?.toLowerCase();
      for (const raw of new Set(text.match(/\b[A-Za-z]{4,9}\b/g) ?? [])) {
        const word = raw.toLowerCase();
        if (VAGUE.has(word) || /ly$/.test(word) || /[A-Z]/.test(raw.slice(1))) continue;
        const inTitle = titleWords.has(stem(word));
        const special = !commonWords.has(word) && !commonWords.has(word.replace(/s$/, "")) && !/(?:ing|ed)$/.test(word);
        if (word !== defined && !(special && (inTitle || seen.get(stem(word))! > 1)) && !(inTitle && !/(?:ing|ed)$/.test(word))) continue;
        const clue = blank(text, word);
        // Naming words make fair answers. A word that takes "the" or follows "to" is an action.
        if (!clue || word !== defined && (/_____ (?:an?|the|how|that|whether|its|their|your|it|them|which|what)\b/.test(clue) || /\b(?:to|can|may|must|should|will|would|not|and then|cannot|does|do) _____/i.test(clue) || /_____ [A-Z][a-z]/.test(clue))) continue;
        const score = (word === defined ? 200 : 0) + (special ? 60 : 0) + (inTitle ? 40 : 0) - (/^The\b/.test(text) ? 25 : 0) - text.length / 10;
        if (score >= 25) offer({ word, clue, score, lesson: index, order: order++, text });
      }
    }
  });
  // One word from a sentence, in the order the course teaches them.
  const usedText = new Set<string>();
  return [...best.values()].sort((a, b) => b.score - a.score || a.order - b.order)
    .filter(choice => !usedText.has(choice.text) && Boolean(usedText.add(choice.text)))
    .sort((a, b) => a.lesson - b.lesson || a.order - b.order)
    .map(({ word, clue }) => ({ word: word.toUpperCase(), clue }));
}

export function huntRounds(words: HuntWord[]): HuntWord[][] {
  const rounds: HuntWord[][] = [];
  for (let at = 0; at < words.length && rounds.length < HUNT_MAX_ROUNDS; at += HUNT_WORDS) {
    const round = words.slice(at, at + HUNT_WORDS);
    if (round.length >= HUNT_MIN_WORDS) rounds.push(round);
  }
  return rounds;
}

const code = (text: string) => { let hash = 5381; for (const letter of text) hash = (Math.imul(hash, 33) ^ letter.charCodeAt(0)) >>> 0; return hash.toString(36); };

/** Every round for a course. The id changes with the words, so a half-played round never meets a different puzzle. */
export function makeHunts(courseId: string, lessons: HuntLesson[], commonWords: ReadonlySet<string>): PuzzleLevel[] {
  return huntRounds(huntWords(lessons, commonWords)).map((words, i) => buildHunt(`${COURSE_HUNT}${courseId}:${i + 1}:${code(words.map(item => item.word + item.clue).join())}`, i + 1, "", words));
}

/** Random numbers that are always the same for the same text. */
export function shuffler(text: string): (n: number) => number {
  let seed = 2166136261;
  for (const letter of text) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  return n => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n);
  };
}

/** Hides the words in a square of letters. The same round always gives the same square. */
export function buildHunt(id: string, ordinal: number, title: string, words: HuntWord[]): PuzzleLevel {
  const below = shuffler(`${id}:${words.map(item => item.word).join()}`);
  // Right and down first, then diagonals, then backwards too.
  const directions = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1]].slice(0, ordinal <= 2 ? 2 : ordinal <= 5 ? 4 : 6) as [number, number][];
  const longest = Math.max(...words.map(item => item.word.length));
  for (let attempt = 0; ; attempt++) {
    const width = Math.max(8, longest) + (attempt > 300 ? 1 : 0);
    const grid: (string | null)[] = new Array(width * width).fill(null);
    const lines = new Map<string, number[]>();
    for (const { word } of [...words].sort((a, b) => b.word.length - a.word.length)) {
      const choices: number[][] = [];
      for (let cell = 0; cell < grid.length; cell++) for (const [dx, dy] of directions) {
        const x = cell % width, y = Math.floor(cell / width), endX = x + dx * (word.length - 1), endY = y + dy * (word.length - 1);
        if (endX < 0 || endY < 0 || endX >= width || endY >= width) continue;
        const line = Array.from(word, (_, n) => (y + dy * n) * width + x + dx * n);
        if (line.every((spot, n) => grid[spot] === null || grid[spot] === word[n])) choices.push(line);
      }
      if (!choices.length) break;
      const line = choices[below(choices.length)]!;
      line.forEach((spot, n) => { grid[spot] = word[n]!; });
      lines.set(word, line);
    }
    if (lines.size < words.length) continue;
    for (let cell = 0; cell < grid.length; cell++) grid[cell] ??= "BCDFGHKLMNPRSTVWYAEIOU"[below(22)]!;
    const text: string[] = [];
    for (let cell = 0; cell < grid.length; cell++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      let line = "";
      for (let x = cell % width, y = Math.floor(cell / width); x >= 0 && y >= 0 && x < width && y < width; x += dx, y += dy) line += grid[y * width + x];
      text.push(line);
    }
    // Every word appears once, so the answer is never in two places. A word inside another gives up in the end.
    if (attempt < 600 && words.some(({ word }) => text.filter(line => line.startsWith(word)).length !== 1)) continue;
    if (text.some(line => RUDE.test(line)) && attempt < 900) continue;
    const order = words.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = below(i + 1); [order[i], order[j]] = [order[j]!, order[i]!]; }
    return { id, game: "words", ordinal, version: 1, width, height: width, cells: grid.map(letter => letter!.charCodeAt(0) - 65), paths: order.map(i => lines.get(words[i]!.word)!), extra: { title, clues: order.map(i => words[i]!.clue) } };
  }
}
