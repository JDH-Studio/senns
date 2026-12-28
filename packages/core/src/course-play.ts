import type { LessonBlock } from "./domain";
import { COURSE_HUNT, type PuzzleLevel } from "./play";
import { sentencesOf, shuffler, stem, VAGUE, type HuntLesson } from "./word-hunt";

/** A quick question for a hint, a life or the end of a level. It is one of the lesson's own checkpoints. */
export interface CourseQuestion { prompt: string; options: string[]; correct: number; explanation: string; lesson: string }
export interface CoursePlay { pairs: PuzzleLevel[]; questions: CourseQuestion[] }
export interface PairTerm { term: string; meaning: string; lesson: string }

const PAIRS_EACH = 6;
const MIN_PAIRS = 4;
const MAX_LEVELS = 40;
const MAX_QUESTIONS = 80;
const MATHS = /[\\$`=<>{}[\]^~≤≥≈∈∀∃∑√×÷⁰-₟]/;

function checkpoints(lessons: HuntLesson[]) {
  return lessons.flatMap(lesson => (lesson.blocks ?? []).filter((block): block is Extract<LessonBlock, { type: "checkpoint" }> => block.type === "checkpoint" && Array.isArray(block.options)).map(block => ({ block, lesson })));
}

function checkpointQuestions(lessons: HuntLesson[]): CourseQuestion[] {
  return checkpoints(lessons).filter(({ block }) => {
    const all = [block.question, block.explanation, ...block.options];
    return all.every(text => typeof text === "string") && !/\b(?:this|the) (?:lesson|chapter|course|handout|lecture|topic|note|notes|section|example|table|figure|diagram|passage|text)\b|\b(?:above|below)\b/i.test(block.question) && block.options.length >= 2 && block.options.length <= 5 && block.options[block.correct_index] !== undefined
      && block.question.length <= 200 && block.options.every(option => option.length <= 110);
  }).map(({ block, lesson }) => ({ prompt: block.question, options: block.options, correct: block.correct_index, explanation: block.explanation ?? "", lesson: lesson.title }));
}

/** The lessons' checkpoints. A course with few of them also asks which term fits a meaning. */
export function courseQuestions(lessons: HuntLesson[]): CourseQuestion[] {
  const questions = checkpointQuestions(lessons);
  const terms = pairTerms(lessons).filter(item => !item.meaning.endsWith("?"));
  if (questions.length < 12 && terms.length >= 4) terms.forEach((item, i) => {
    const below = shuffler(item.term + item.meaning);
    const others = terms.filter((_, at) => at !== i);
    const options = [item.term];
    while (options.length < 4) options.push(others.splice(below(others.length), 1)[0]!.term);
    questions.push({ prompt: `Which term means this? ${item.meaning}`, options, correct: 0, explanation: `${item.term}: ${item.meaning}.`, lesson: item.lesson });
  });
  return questions.slice(0, MAX_QUESTIONS);
}

const tidy = (text: string) => { const clean = text.replace(/\s+/g, " ").trim().replace(/[.;:,]$/, ""); return clean.charAt(0).toUpperCase() + clean.slice(1); };
const DEFINES = /^(?:(?:An?|The)\s+)?([A-Za-z][a-z-]+(?: [a-z][a-z-]+)?)(?: \([^)]*\))? (is|are|means|mean|refers to) (.+)$/;
const NOT_A_TERM = /^(?:this|that|these|those|it|they|there|here|nobody|everybody|nothing|yes|real|usual|main|best|what|which|who|when|where|he|she|we|you|each|every|some|most|many|all|both|one|two|three|another|other|such|its|their|your|our|if|for|in|on|at|by|with|as|to|not|also|then|only|common|another|key)\b/i;
const MEANING = /^(?:an?|the|any|when|how|one|two|three|people|things|substances|organisms|animals|plants|cells|rules|ideas|living|physical|movement|change|loss|study|process|ability)\b/i;

/** Terms with a short meaning: lesson cards first, then sentences that say what something is. */
export function pairTerms(lessons: HuntLesson[]): PairTerm[] {
  const found = new Map<string, PairTerm>();
  const meanings = new Set<string>();
  const offer = (lesson: string, rawTerm: string, rawMeaning: string, question = false) => {
    const term = tidy(rawTerm).replace(/^(?:What (?:is|are) )?(?:(?:an?|the)\s+)?/i, "").replace(/\?$/, "").trim();
    const meaning = question ? rawMeaning.trim() : tidy(rawMeaning.split(/;|:|, (?:and|not|but|so|which|while) | and (?:may|can|is|are) |\. /)[0]!);
    const words = term.split(" ");
    const parts = (term.match(/[A-Za-z]{3,}/g) ?? []).map(stem);
    if (term.length < 3 || term.length > 20 || words.length > 2 || words.at(-1)!.length < 2 || !/^[A-Za-z][A-Za-z -]+$/.test(term) || NOT_A_TERM.test(term) || / (?:for|of|in|to|by|with|it|them)$/.test(term) || words.some(word => VAGUE.has(word.toLowerCase()))) return;
    if (meaning.length < 10 || meaning.length > 66 || meaning.split(" ").length < (question ? 3 : 4) || MATHS.test(meaning) || /\b(?:above|below|this|these|those|same|here|following|statement|correct|true|false|it|they|them|not)\b/i.test(meaning) || /\?./.test(meaning) || /^that |, (?:an? )?\w+ (?:is|are) | and [A-Z]\w+ the /.test(meaning) || (words.length === 1 && /^The \w+ \w+$/.test(meaning) && /full|small|large|main|next|first|last/.test(meaning))) return;
    if ((meaning.match(/[A-Za-z]{3,}/g) ?? []).some(word => parts.includes(stem(word)))) return;
    const key = parts.join(" ");
    // Two terms that share a word, such as "random error" and "random", could fit the same meaning.
    if ([...found.keys()].some(other => other.split(" ").some(part => parts.includes(part))) || meanings.has(meaning.toLowerCase())) return;
    found.set(key, { term: tidy(term), meaning, lesson });
    meanings.add(meaning.toLowerCase());
  };
  for (const lesson of lessons) {
    for (const card of lesson.flashcards ?? []) {
      if (typeof card.front !== "string" || typeof card.back !== "string") continue;
      const back = card.back.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]!.replace(/^(?:It|They) (?:is|are|means?) /, "");
      if (/^What (?:is|are) (?:an? )?\w+(?: \w+)?\?$/.test(card.front) || !card.front.includes("?")) offer(lesson.title, card.front, back);
      else offer(lesson.title, back, card.front, true);
    }
    for (const text of sentencesOf(lesson)) {
      const match = DEFINES.exec(text.replace(/[.]$/, ""));
      if (match && (match[2] === "means" || match[2] === "refers to" || MEANING.test(match[3]!))) offer(lesson.title, match[1]!, match[3]!);
    }
    for (const { block } of checkpoints([lesson])) if (block.question.endsWith("?")) offer(lesson.title, block.options[block.correct_index] ?? "", block.question, true);
  }
  return [...found.values()];
}

const hash = (text: string) => { let value = 5381; for (const letter of text) value = (Math.imul(value, 33) ^ letter.charCodeAt(0)) >>> 0; return value.toString(36); };

/** Pairs where the two cards are a term and its meaning. */
export function makePairs(courseId: string, lessons: HuntLesson[]): PuzzleLevel[] {
  const terms = pairTerms(lessons);
  const levels: PuzzleLevel[] = [];
  for (let at = 0; at < terms.length && levels.length < MAX_LEVELS; at += PAIRS_EACH) {
    const group = terms.slice(at, at + PAIRS_EACH);
    if (group.length < MIN_PAIRS) break;
    const id = `${COURSE_HUNT}${courseId}:pairs:${levels.length + 1}:${hash(group.map(item => item.term + item.meaning).join())}`;
    const deck = group.flatMap((item, i) => [{ value: i, text: item.term, term: true }, { value: i, text: item.meaning, term: false }]);
    const below = shuffler(id);
    for (let i = deck.length - 1; i > 0; i--) { const j = below(i + 1); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
    levels.push({ id, game: "pairs", ordinal: levels.length + 1, version: 1, width: group.length < PAIRS_EACH ? 2 : 3, cells: deck.map(card => card.value), extra: { cards: deck.map(card => card.text), terms: deck.flatMap((card, i) => card.term ? [i] : []) } });
  }
  return levels;
}

export const makeCoursePlay = (courseId: string, lessons: HuntLesson[]): CoursePlay => ({ pairs: makePairs(courseId, lessons), questions: courseQuestions(lessons) });
