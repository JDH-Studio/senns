import type { PairTerm } from "./course-play";
import { pairTerms } from "./course-play";
import type { HuntLesson } from "./word-hunt";

export type OrderedPuzzle = { title: string; steps: string[]; shuffled: string[]; explanation: string; lesson: string };
export type SortPuzzle = { buckets: { name: string; items: string[] }[]; explanation: string; lesson: string };
export type BugPuzzle = {
  text: string;
  wrong: string;
  correctText: string;
  explanation: string;
  lesson: string;
  kind?: "definition" | "code";
  lines?: string[];
  correctLines?: string[];
};
export type CrosswordEntry = { answer: string; clue: string; lesson: string; row: number; col: number; direction: "across" | "down" };
export type CrosswordPuzzle = { width: number; height: number; entries: CrosswordEntry[] };

const clean = (s: string) => s.trim().replace(/\s+/g, " ");
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const shuffle = <T,>(items: T[], seed: string) => {
  const out = [...items]; let x = hash(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const j = (x >>> 0) % (i + 1); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
};

const orderedGeneral = [
  ["Open the application", "Enter the required details", "Submit the form"],
  ["Read the question", "Choose an answer", "Review the result"],
  ["Gather the materials", "Measure each material", "Record the measurements"],
  ["Write a topic sentence", "Add supporting details", "Write a conclusion"],
  ["Turn on the computer", "Sign in to the account", "Open the document"],
  ["Identify the known values", "Choose the operation", "Calculate and check"],
  ["Plant the seed", "Water the soil", "Place it in sunlight"],
  ["Wash the hands", "Rinse with clean water", "Dry with a clean towel"],
  ["Read the instructions", "Complete each step", "Check the finished work"],
  ["Choose a destination", "Plan the route", "Check the travel time"],
].map((items, i) => ({ type: "list" as const, ordered: true, items, title: ["Send a form", "Answer a quiz question", "Take a measurement", "Write a paragraph", "Open a document", "Solve a sum", "Grow a seedling", "Wash your hands", "Finish a task", "Plan a trip"][i] }));

const sortGeneral: Array<[string, string[], string, string[]]> = [
  ["Input devices", ["Keyboard", "Mouse", "Microphone"], "Output devices", ["Monitor", "Speaker", "Printer"]],
  ["Mammals", ["Dolphin", "Bat", "Elephant"], "Birds", ["Eagle", "Ostrich", "Parrot"]],
  ["Even numbers", ["12", "28", "64"], "Odd numbers", ["15", "31", "79"]],
  ["Nouns", ["river", "teacher", "market"], "Verbs", ["write", "climb", "think"]],
  ["Renewable sources", ["sunlight", "wind", "flowing water"], "Fossil fuels", ["coal", "petroleum", "natural gas"]],
  ["Nigerian states", ["Lagos", "Kano", "Enugu"], "African countries", ["Ghana", "Kenya", "Egypt"]],
  ["Solids", ["ice", "iron", "salt"], "Liquids", ["water", "oil", "milk"]],
  ["Punctuation", ["comma", "full stop", "question mark"], "Parts of speech", ["adjective", "pronoun", "conjunction"]],
];

const generalPairs: Array<[string, string, string]> = [
  ["Keyboard", "A device used to enter text and commands into a computer.", "Computing"],
  ["Monitor", "A screen that displays visual output from a computer.", "Computing"],
  ["Mouse", "A pointing device used to move a cursor and select items.", "Computing"],
  ["Speaker", "A device that converts audio signals into sound.", "Computing"],
  ["Printer", "A device that produces a paper copy of digital content.", "Computing"],
  ["Microphone", "An input device that converts sound into an electrical or digital signal.", "Computing"],
  ["CPU", "The processor that executes instructions in a computer.", "Computing"],
  ["RAM", "Temporary working memory used by programs while they run.", "Computing"],
  ["Browser", "Software used to access and view websites.", "Computing"],
  ["File", "A named collection of data stored on a device.", "Computing"],
  ["Heart", "A muscular organ that pumps blood through the body.", "Science"],
  ["Lungs", "Organs that exchange oxygen and carbon dioxide during breathing.", "Science"],
  ["Root", "The plant part that usually absorbs water and anchors the plant.", "Science"],
  ["Evaporation", "The change of a liquid into a gas at its surface.", "Science"],
  ["Condensation", "The change of a gas into a liquid.", "Science"],
  ["Gravity", "The attraction between objects that have mass.", "Science"],
  ["Habitat", "The natural place where an organism lives.", "Science"],
  ["Molecule", "A group of atoms bonded together.", "Science"],
  ["Numerator", "The number above the line in a fraction.", "Maths"],
  ["Denominator", "The number below the line in a fraction.", "Maths"],
  ["Perimeter", "The total distance around the outside of a shape.", "Maths"],
  ["Area", "The amount of surface covered by a two-dimensional shape.", "Maths"],
  ["Quotient", "The result of dividing one number by another.", "Maths"],
  ["Factor", "A whole number that divides another whole number exactly.", "Maths"],
  ["Noun", "A word that names a person, place, thing, or idea.", "English"],
  ["Verb", "A word that expresses an action or state.", "English"],
  ["Adjective", "A word that describes or modifies a noun.", "English"],
  ["Pronoun", "A word used in place of a noun.", "English"],
  ["Synonym", "A word with the same or a similar meaning as another word.", "English"],
  ["Antonym", "A word with an opposite meaning to another word.", "English"],
  ["Lagos", "A state in southwestern Nigeria whose capital is Ikeja.", "Nigeria"],
  ["Abuja", "Nigeria's capital city, located in the Federal Capital Territory.", "Nigeria"],
  ["Niger", "A major river that flows through western Africa and Nigeria.", "Nigeria"],
  ["Benue", "A major river that joins the Niger at Lokoja.", "Nigeria"],
  ["Naira", "The currency of Nigeria.", "Nigeria"],
  ["Kano", "A state in northern Nigeria whose capital is a major commercial city.", "Nigeria"],
];

const explicitGeneralBugs: BugPuzzle[] = [
  ...([
    ["Keyboard", "Mouse"], ["Monitor", "Printer"], ["Microphone", "Speaker"], ["RAM", "File"],
    ["Heart", "Lungs"], ["Root", "Leaf"], ["Evaporation", "Condensation"], ["Habitat", "Ecosystem"],
    ["Numerator", "Denominator"], ["Perimeter", "Area"], ["Quotient", "Factor"],
    ["Noun", "Verb"], ["Adjective", "Pronoun"], ["Synonym", "Antonym"],
    ["Lagos", "Kano"], ["Abuja", "Lagos"], ["Niger", "Benue"], ["Naira", "Cedi"],
  ] as Array<[string, string]>).map(([answer, wrong]) => {
    const fact = generalPairs.find(pair => pair[0] === answer)!;
    const meaning = fact[1].replace(/^(A|An|The) /, article => article.toLowerCase());
    return { text: `${wrong} means ${meaning.replace(/[.]$/, "")}.`, wrong, correctText: `${answer} means ${meaning}`, explanation: `${answer}: ${fact[1]}`, lesson: fact[2], kind: "definition" as const };
  }),
  ...([
    { lines: ["let score = 10;", "console.log(score);"], wrong: "console.log(scroe);", correctLines: ["let score = 10;", "console.log(score);"], lesson: "Computing" },
    { lines: ["const total = 4 + 5;", "console.log(totel);"], wrong: "console.log(totel);", correctLines: ["const total = 4 + 5;", "console.log(total);"], lesson: "Computing" },
    { lines: ["let count = 3;", "count = count + 1;", "count = count +;"], wrong: "count = count +;", correctLines: ["let count = 3;", "count = count + 1;", "console.log(count);"], lesson: "Computing" },
    { lines: ["// Calculate rectangle area", "const width = 4;", "const height = 3;", "const area = width + height;"], wrong: "const area = width + height;", correctLines: ["// Calculate rectangle area", "const width = 4;", "const height = 3;", "const area = width * height;"], lesson: "Maths" },
  ] as Array<{ lines: string[]; wrong: string; correctLines: string[]; lesson: string }>).map(item => {
    const wrong = item.wrong;
    const lines = item.lines.map((line, i) => i === item.lines.length - 1 ? item.wrong : line);
    return { text: lines.join("\n"), wrong, correctText: item.correctLines.join("\n"), explanation: `Correct version: ${item.correctLines.join(" ")}`, lesson: item.lesson, kind: "code" as const, lines, correctLines: item.correctLines };
  }),
];

const generalBlocks: HuntLesson["blocks"] = [
  ...orderedGeneral,
  ...sortGeneral.flatMap(([firstName, firstItems, secondName, secondItems]) => [
    { type: "heading" as const, text: firstName }, { type: "list" as const, items: firstItems },
    { type: "heading" as const, text: secondName }, { type: "list" as const, items: secondItems },
  ]),
];

/** Hand-checked fallback used when a published lesson cannot form a game. */
export const GENERAL_ARCADE_LESSON: HuntLesson = {
  title: "General", blocks: generalBlocks,
  flashcards: generalPairs.map(([front, back]) => ({ front, back })),
};

export function buildCodeOrder(lessons: HuntLesson[]): OrderedPuzzle[] {
  const puzzles: OrderedPuzzle[] = [];
  for (const lesson of lessons) for (const block of lesson.blocks ?? []) {
    let steps: string[] | undefined;
    let title = lesson.title;
    if (block.type === "list" && block.ordered) { steps = block.items; title = "title" in block && typeof block.title === "string" ? block.title : "Ordered lesson steps"; }
    if (block.type === "worked_example") { title = block.title; steps = [...block.steps.map(s => s.calculation), block.answer]; }
    if (!steps || steps.length < 3 || steps.length > 8 || steps.some(s => !clean(s) || clean(s).length > 110)) continue;
    if (new Set(steps.map(s => s.toLowerCase())).size !== steps.length) continue;
    const ordered = steps.map(clean);
    let scrambled = shuffle(ordered, lesson.title + title + steps.join("|"));
    if (scrambled.every((step, i) => step === ordered[i])) scrambled = [...scrambled.slice(1), scrambled[0]!];
    puzzles.push({ title, steps: ordered, shuffled: scrambled, explanation: "Put the steps in the order shown in the lesson.", lesson: lesson.title });
  }
  return puzzles;
}

export function buildSortIt(lessons: HuntLesson[]): SortPuzzle[] {
  const puzzles: SortPuzzle[] = [];
  for (const lesson of lessons) {
    let heading = "";
    const categories: { name: string; items: string[] }[] = [];
    for (const block of lesson.blocks ?? []) {
      if (block.type === "heading") { heading = clean(block.text); continue; }
      if (block.type !== "list" || block.ordered || !heading || block.items.length < 2 || block.items.length > 6) continue;
      if (categories.some(c => c.name.toLowerCase() === heading.toLowerCase())) continue;
      if (block.items.some(s => !clean(s) || clean(s).length > 65)) continue;
      categories.push({ name: heading, items: block.items.map(clean) }); heading = "";
      if (categories.length === 2) {
        const all = categories.flatMap(category => category.items.map(item => item.toLowerCase()));
        if (new Set(all).size === all.length) puzzles.push({ buckets: categories.splice(0), explanation: "Each item belongs in the category named on its bucket.", lesson: lesson.title });
        else categories.length = 0;
      }
    }
  }
  return puzzles;
}

export function buildBugHunt(lessons: HuntLesson[]): BugPuzzle[] {
  // The swapped-in term comes from the same lesson. A pair is skipped when either meaning names the
  // other term, or when the two meanings read alike, so the false sentence cannot also be true.
  const words = (text: string) => new Set(text.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  const alike = (a: string, b: string) => {
    const left = words(a), right = words(b);
    return [...left].filter(word => right.has(word)).length * 2 >= Math.min(left.size, right.size);
  };
  const out = lessons.filter(lesson => lesson.title !== "General").flatMap(lesson => {
    // A meaning written as a question cannot be turned into a "X means ..." statement.
    const terms = pairTerms([lesson]).filter(item => !item.meaning.endsWith("?"));
    return terms.flatMap((item, index) => {
      const others = [...terms.slice(index + 1), ...terms.slice(0, index)];
      const distractor = others.find(other => other.term !== item.term && !alike(item.meaning, other.meaning)
        && !item.meaning.toLowerCase().includes(other.term.toLowerCase())
        && !other.meaning.toLowerCase().includes(item.term.toLowerCase()));
      if (!distractor) return [];
      const meaning = item.meaning.replace(/^(A|An|The) /, article => article.toLowerCase()).replace(/[.]$/, "");
      return [{ text: `${distractor.term} means ${meaning}.`, wrong: distractor.term, correctText: `${item.term} means ${meaning}.`, explanation: `${item.term}: ${item.meaning}`, lesson: item.lesson, kind: "definition" as const }];
    });
  });
  // General items never appear in a course deck.
  return lessons.every(lesson => lesson.title === "General") ? explicitGeneralBugs : out;
}

type Cell = { r: number; c: number; ch: string };
function placement(answer: string, row: number, col: number, direction: "across" | "down"): Cell[] {
  return [...answer].map((ch, i) => ({ r: row + (direction === "down" ? i : 0), c: col + (direction === "across" ? i : 0), ch }));
}

/** Builds a connected crossword containing 5–8 distinct entries. */
export function buildCrossword(terms: PairTerm[], minimum = 5): CrosswordPuzzle | null {
  const unique = terms.map(t => ({ ...t, answer: t.term.toUpperCase().replace(/[^A-Z]/g, "") }))
    .filter(t => t.answer.length >= 3 && t.answer.length <= 12 && !new RegExp(`(^|[^A-Z])${t.answer}([^A-Z]|$)`).test(t.meaning.toUpperCase()))
    .filter((t, i, all) => all.findIndex(x => x.answer === t.answer) === i);
  for (let start = 0; start < unique.length; start++) {
    const chosen = [...unique.slice(start), ...unique.slice(0, start)].slice(0, 8);
    if (chosen.length < minimum) return null;
    const placed: CrosswordEntry[] = [];
    const cells = new Map<string, string>();
    const first = chosen[0]!;
    placed.push({ answer: first.answer, clue: first.meaning, lesson: first.lesson, row: 0, col: 0, direction: "across" });
    for (const cell of placement(first.answer, 0, 0, "across")) cells.set(`${cell.r},${cell.c}`, cell.ch);
    for (const term of chosen.slice(1)) {
      let found: CrosswordEntry | undefined;
      let best = Infinity;
      for (const existing of placed) for (const anchor of placement(existing.answer, existing.row, existing.col, existing.direction)) {
        for (let i = 0; i < term.answer.length; i++) {
          if (term.answer[i] !== anchor.ch) continue;
          const direction = existing.direction === "across" ? "down" : "across";
          const row = anchor.r - (direction === "down" ? i : 0), col = anchor.c - (direction === "across" ? i : 0);
          const cellsHere = placement(term.answer, row, col, direction);
          const crossing = cellsHere.some(cell => cells.get(`${cell.r},${cell.c}`) === cell.ch);
          const clear = cellsHere.every(cell => !cells.has(`${cell.r},${cell.c}`) || cells.get(`${cell.r},${cell.c}`) === cell.ch);
          const sidesClear = cellsHere.every(cell => cells.has(`${cell.r},${cell.c}`) || (direction === "across" ? !cells.has(`${cell.r - 1},${cell.c}`) && !cells.has(`${cell.r + 1},${cell.c}`) : !cells.has(`${cell.r},${cell.c - 1}`) && !cells.has(`${cell.r},${cell.c + 1}`)));
          // The squares just before and after a word must be empty, or two words run together.
          const last = cellsHere.at(-1)!;
          const endsClear = !cells.has(direction === "across" ? `${row},${col - 1}` : `${row - 1},${col}`) && !cells.has(direction === "across" ? `${last.r},${last.c + 1}` : `${last.r + 1},${last.c}`);
          if (!crossing || !clear || !sidesClear || !endsClear) continue;
          // Keep the grid as small and square as it can be, so it fits a phone.
          const all = [...cellsHere, ...[...cells.keys()].map(key => { const [r, c] = key.split(",").map(Number); return { r: r!, c: c! }; })];
          const height = Math.max(...all.map(x => x.r)) - Math.min(...all.map(x => x.r)) + 1;
          const width = Math.max(...all.map(x => x.c)) - Math.min(...all.map(x => x.c)) + 1;
          const size = Math.max(width, height) * 100 + width + height;
          if (width <= 12 && height <= 14 && size < best) { best = size; found = { answer: term.answer, clue: term.meaning, lesson: term.lesson, row, col, direction }; }
        }
      }
      if (!found) continue;
      placed.push(found);
      for (const cell of placement(found.answer, found.row, found.col, found.direction)) cells.set(`${cell.r},${cell.c}`, cell.ch);
    }
    if (placed.length >= minimum) {
      const minR = Math.min(...placed.map(entry => entry.row)), minC = Math.min(...placed.map(entry => entry.col));
      const entries = placed.map(entry => ({ ...entry, row: entry.row - minR, col: entry.col - minC }));
      return { width: Math.max(...entries.map(e => e.col + (e.direction === "across" ? e.answer.length : 1))), height: Math.max(...entries.map(e => e.row + (e.direction === "down" ? e.answer.length : 1))), entries };
    }
  }
  return null;
}

export const courseArcade = (lessons: HuntLesson[]) => ({
  codeOrder: buildCodeOrder(lessons), sortIt: buildSortIt(lessons), bugHunt: buildBugHunt(lessons), crossword: buildCrossword(pairTerms(lessons)),
});
