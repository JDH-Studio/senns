import type { PairTerm } from "./course-play";
import { pairTerms, swipeStatements } from "./course-play";
import type { HuntLesson } from "./word-hunt";

export type OrderedPuzzle = { title: string; steps: string[]; shuffled: string[]; explanation: string; lesson: string; reasons?: string[]; code?: boolean };
export type SortPuzzle = { buckets: { name: string; items: string[] }[]; explanation: string; lesson: string; notes?: Record<string, string> };
export type BugPuzzle = {
  text: string;
  wrong: string;
  correctText: string;
  explanation: string;
  lesson: string;
  kind?: "definition" | "code" | "answers";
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
  { title: "Add up a list of prices (JavaScript)", code: true, items: ["const prices = [200, 350, 150];", "let total = 0;", "for (const price of prices) {", "  total += price;", "}", "console.log(total);"], why: "The list and the total are set up first. The loop then adds each price, and the total is printed once the loop has closed." },
  { title: "Find the largest number (Python)", code: true, items: ["numbers = [4, 9, 2]", "largest = numbers[0]", "for n in numbers:", "    if n > largest:", "        largest = n", "print(largest)"], why: "Start with the first number as the largest, compare every number with it, and print after the loop." },
  { title: "Write a function and call it (Python)", code: true, items: ["def square(x):", "    result = x * x", "    return result", "answer = square(5)", "print(answer)"], why: "A function is defined before it is called, and its value is returned before it can be printed." },
  { title: "Check whether a student passed (JavaScript)", code: true, items: ["const score = 62;", "if (score >= 40) {", "  console.log(\"Pass\");", "} else {", "  console.log(\"Fail\");", "}"], why: "The score is set, then tested. The pass branch comes with the if, and the fail branch follows else." },
  { title: "Count down with a loop (Python)", code: true, items: ["count = 3", "while count > 0:", "    print(count)", "    count = count - 1", "print(\"Go\")"], why: "The loop prints the number, then lowers it. \"Go\" is outside the loop, so it prints last." },
  { title: "Stages of the software development life cycle", code: false, items: ["Gather the requirements", "Design the system", "Write the code", "Test the software", "Release and maintain it"], why: "You need to know what to build before designing it, and you design before coding, testing and releasing." },
  { title: "How a web page reaches your screen", code: false, items: ["You type the address", "DNS finds the server's IP address", "The browser sends a request", "The server sends back a response", "The browser draws the page"], why: "The browser needs the IP address before it can send a request, and can only draw what the server sends back." },
  { title: "The scientific method", code: false, items: ["Make an observation", "Ask a question", "State a hypothesis", "Carry out an experiment", "Draw a conclusion"], why: "A hypothesis answers the question raised by the observation, and the experiment tests it before you conclude." },
  { title: "The water cycle, starting from the sea", code: false, items: ["The sun heats the water", "Water evaporates", "Vapour cools and condenses into clouds", "Rain falls", "Water flows back to the sea"], why: "Heat causes evaporation, cooling causes condensation, and the droplets fall and drain back." },
  { title: "Stages of mitosis", code: false, items: ["Prophase", "Metaphase", "Anaphase", "Telophase"], why: "Chromosomes condense, line up in the middle, separate, then two new nuclei form." },
  { title: "How a bill becomes law in Nigeria", code: false, items: ["The bill has its first reading", "It is debated at second reading", "A committee studies it", "The third reading passes it", "The President signs it"], why: "A bill is introduced, debated, examined in detail and passed before it goes to the President for assent." },
  { title: "Solve 2x + 6 = 14", code: false, items: ["2x + 6 = 14", "2x = 14 - 6", "2x = 8", "x = 8 ÷ 2", "x = 4"], why: "Remove the 6 from the left first, then divide both sides by 2." },
].map(item => ({ type: "list" as const, ordered: true, ...item }));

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
    { lines: ["let score = 10;", "score = score + 5;", "console.log(scroe);"], at: 2, fix: "console.log(score);", why: "The variable is called score. \"scroe\" is a spelling mistake, so JavaScript cannot find it.", lesson: "Computing" },
    { lines: ["const total = 4;", "total = total + 1;", "console.log(total);"], at: 0, fix: "let total = 4;", why: "A const cannot be given a new value. Use let when the value will change.", lesson: "Computing" },
    { lines: ["const width = 4;", "const height = 3;", "const area = width + height;"], at: 2, fix: "const area = width * height;", why: "The area of a rectangle is width times height, not width plus height.", lesson: "Maths" },
    { lines: ["names = [\"Ada\", \"Bayo\"]", "print(names[2])", "print(len(names))"], at: 1, fix: "print(names[1])", why: "List positions start at 0, so a list of two has positions 0 and 1 only.", lesson: "Computing" },
    { lines: ["score = 50", "if score = 50:", "    print(\"Half marks\")"], at: 1, fix: "if score == 50:", why: "A single = gives a value. A comparison needs ==.", lesson: "Computing" },
    { lines: ["for (let i = 0; i < 3; i--) {", "  console.log(i);", "}"], at: 0, fix: "for (let i = 0; i < 3; i++) {", why: "i-- makes i smaller each time, so the loop never ends. It must count up with i++.", lesson: "Computing" },
    { lines: ["def double(x):", "    x * 2", "print(double(4))"], at: 1, fix: "    return x * 2", why: "Without return the function gives back nothing, so None is printed.", lesson: "Computing" },
    { lines: ["SELECT name", "WHERE students", "ORDER BY name;"], at: 1, fix: "FROM students", why: "SQL names the table with FROM. WHERE is for conditions.", lesson: "Computing" },
  ] as Array<{ lines: string[]; at: number; fix: string; why: string; lesson: string }>).map(item => {
    const correctLines = item.lines.map((line, i) => i === item.at ? item.fix : line);
    return { text: item.lines.join("\n"), wrong: item.lines[item.at]!, correctText: correctLines.join("\n"), explanation: item.why, lesson: item.lesson, kind: "code" as const, lines: item.lines, correctLines };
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

// A worked step is TeX with no delimiters. Steps written as words are left as they are.
const asMaths = (step: string) => /\\[([]|`/.test(step) || (!/\\[a-zA-Z]+|\^|_\{/.test(step) && /[A-Za-z]{3,} [A-Za-z]{2,}/.test(step)) ? step : `\\(${step}\\)`;

export function buildCodeOrder(lessons: HuntLesson[]): OrderedPuzzle[] {
  const puzzles: OrderedPuzzle[] = [];
  for (const lesson of lessons) for (const block of lesson.blocks ?? []) {
    let steps: string[] | undefined;
    let title = lesson.title;
    let explanation = `This is the order given in the lesson “${lesson.title}”.`;
    let reasons: string[] | undefined;
    let code = false;
    if (block.type === "list" && block.ordered) {
      steps = block.items.map(clean);
      // The general set carries its own title, explanation and code layout.
      const own = block as { title?: string; why?: string; code?: boolean };
      if (own.title) title = own.title;
      if (own.why) explanation = own.why;
      if (own.code) { code = true; steps = block.items; }
    }
    if (block.type === "worked_example") {
      title = block.problem;
      steps = block.steps.map(step => asMaths(clean(step.calculation)));
      reasons = block.steps.map(step => step.explanation);
      explanation = `Answer: ${block.answer}`;
    }
    if (!steps || steps.length < 3 || steps.length > 8 || steps.some(step => !step.trim() || step.length > 170)) continue;
    if (new Set(steps.map(step => step.toLowerCase())).size !== steps.length) continue;
    let scrambled = shuffle(steps, lesson.title + title + steps.join("|"));
    if (scrambled.every((step, i) => step === steps![i])) scrambled = [...scrambled.slice(1), scrambled[0]!];
    puzzles.push({ title, steps, shuffled: scrambled, explanation, reasons, code, lesson: lesson.title });
  }
  return puzzles;
}

function listPuzzles(lessons: HuntLesson[]): SortPuzzle[] {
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
        if (new Set(all).size === all.length) {
          const buckets = categories.splice(0);
          puzzles.push({ buckets, explanation: buckets.map(bucket => `${bucket.name}: ${bucket.items.join(", ")}.`).join("\n"), lesson: lesson.title });
        } else categories.length = 0;
      }
    }
  }
  return puzzles;
}

/** Terms from two different lessons, sorted back into the lesson that teaches them. */
function topicPuzzles(lessons: HuntLesson[]): SortPuzzle[] {
  const terms = pairTerms(lessons);
  const text = new Map(lessons.map(lesson => [lesson.title, JSON.stringify([lesson.blocks, lesson.flashcards]).toLowerCase()]));
  const groups = lessons.filter(lesson => lesson.title !== "General" && lesson.title.length <= 60)
    .map(lesson => ({ name: lesson.title, terms: terms.filter(term => term.lesson === lesson.title) }))
    .filter(group => group.terms.length >= 2);
  const puzzles: SortPuzzle[] = [];
  for (let at = 0; at + 1 < groups.length; at += 2) {
    const pair = [groups[at]!, groups[at + 1]!];
    // A term the other lesson also mentions could fairly go in either bucket, so it is left out.
    const buckets = pair.map((group, i) => ({ name: group.name, terms: group.terms.filter(item => !text.get(pair[1 - i]!.name)!.includes(item.term.toLowerCase())).slice(0, 4) }));
    if (buckets.some(bucket => bucket.terms.length < 2)) continue;
    puzzles.push({
      buckets: buckets.map(bucket => ({ name: bucket.name, items: bucket.terms.map(item => item.term) })),
      explanation: buckets.flatMap(bucket => bucket.terms.map(item => item.meaning.endsWith("?") ? `${item.term} answers: ${item.meaning}` : `${item.term}: ${item.meaning}.`)).join("\n"),
      lesson: pair[0]!.name,
    });
  }
  return puzzles;
}

export function buildSortIt(lessons: HuntLesson[]): SortPuzzle[] {
  return [...listPuzzles(lessons), ...topicPuzzles(lessons)];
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
  return lessons.every(lesson => lesson.title === "General") ? explicitGeneralBugs : [...out, ...answerBugs(lessons)];
}

/** Three of the course's questions with an answer beside each, one of them wrong. */
function answerBugs(lessons: HuntLesson[]): BugPuzzle[] {
  const cards = swipeStatements(lessons).filter(card => card.shown !== undefined);
  const right = cards.filter(card => card.answer), wrong = cards.filter(card => !card.answer);
  const line = (card: (typeof cards)[number]) => `${card.text} → ${card.shown}`;
  return wrong.slice(0, Math.floor(right.length / 2)).map((card, i) => {
    const lines = shuffle([line(right[i * 2]!), line(card), line(right[i * 2 + 1]!)], card.text);
    return { text: lines.join("\n"), wrong: line(card), correctText: card.explanation, explanation: `${card.text}\n${card.explanation}`, lesson: card.lesson, kind: "answers" as const, lines };
  });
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
