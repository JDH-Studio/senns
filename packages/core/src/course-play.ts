import type { LessonBlock } from "./domain";
import { buildBugHunt, buildCodeOrder, buildCrossword, buildSortIt } from "./arcade-play";
import { COURSE_HUNT, type PuzzleLevel } from "./play";
import { sentencesOf, shuffler, stem, VAGUE, type HuntLesson } from "./word-hunt";

/** A quick question for a hint, a life or the end of a level. It is one of the lesson's own checkpoints. */
export interface CourseQuestion { prompt: string; options: string[]; correct: number; explanation: string; lesson: string }
/** `shown` is an answer offered for the question in `text`; without it `text` is a statement. */
export interface SwipeStatement { text: string; shown?: string; answer: boolean; explanation: string; lesson: string }
export interface CoursePlay { pairs: PuzzleLevel[]; questions: CourseQuestion[]; swipe: SwipeStatement[]; codeOrder: import("./arcade-play").OrderedPuzzle[]; sortIt: import("./arcade-play").SortPuzzle[]; bugHunt: import("./arcade-play").BugPuzzle[]; crossword: import("./arcade-play").CrosswordPuzzle | null }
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

// A card must be plainly true or false on its own, so negatives, choose-from-the-list wording and blanks are left out.
const UNCLEAR = /\b(?:not|except|least|false|incorrect|cannot|never)\b|n't\b|\bwhich (?:of|one)\b|\b(?:following|these|those|above|below|best describes|most likely|statements?|options?|pairs?)\b|_{2,}|\.\.\.|…|\b(?:this|the) (?:lesson|chapter|course|handout|lecture|topic|note|notes|section|example|table|figure|diagram|passage|text)\b/i;
const OPTION_REFERENCE = /\b(?:all|none|both|neither)\b|\b[A-E](?:\s*(?:,|and|or)\s*[A-E])+\b|\b(?:first|second|third|fourth|last) (?:option|one)\b/i;

/** One card for each checkpoint that reads clearly, half with its right answer and half with a wrong one. */
export function swipeStatements(lessons: HuntLesson[]): SwipeStatement[] {
  const seen = new Set<string>();
  let made = 0;
  return checkpoints(lessons).flatMap(({ block, lesson }) => {
    if (!Array.isArray(block.options) || typeof block.question !== "string") return [];
    const question = block.question.trim();
    const why = typeof block.explanation === "string" ? block.explanation.trim() : "";
    const options = block.options.map(option => String(option).trim().replace(/(?<!\\)[.!?]+$/, ""));
    const correct = options[block.correct_index];
    if (!correct || why.split(/\s+/).length < 4 || question.length > 160 || seen.has(question.toLowerCase()) || UNCLEAR.test(question) || OPTION_REFERENCE.test(correct) || correct.length > 90) return [];
    const wrong = options.map((option, index) => ({ option, index })).filter(({ option, index }) => index !== block.correct_index && option && option.length <= 90 && !OPTION_REFERENCE.test(option) && option.toLowerCase() !== correct.toLowerCase());
    if (!wrong.length) return [];
    seen.add(question.toLowerCase());
    const answer = made++ % 2 === 0;
    const pick = wrong.find(({ index }) => block.option_explanations?.[String(index)]) ?? wrong[0]!;
    const reason = answer ? "" : block.option_explanations?.[String(pick.index)]?.trim() ?? "";
    const explanation = [`Answer: ${correct}.`, why, reason && `Why not ${pick.option}: ${reason}`].filter(Boolean).join("\n");
    return [{ text: question, shown: answer ? correct : pick.option, answer, explanation, lesson: lesson.title }];
  }).slice(0, MAX_QUESTIONS);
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

export const makeCoursePlay = (courseId: string, lessons: HuntLesson[]): CoursePlay => ({ ...importArcade(lessons), pairs: makePairs(courseId, lessons), questions: courseQuestions(lessons), swipe: swipeStatements(lessons) });

function importArcade(lessons: HuntLesson[]) {
  // Kept as a function so course builders remain deterministic and request-local.
  return { codeOrder: buildCodeOrder(lessons), sortIt: buildSortIt(lessons), bugHunt: buildBugHunt(lessons), crossword: buildCrossword(pairTerms(lessons)) };
}

/** Reviewed General cards. Each false card names an unambiguous everyday or computing fact. */
export const GENERAL_SWIPE: SwipeStatement[] = [
  { text: "HTML is a markup language used to structure web pages.", answer: true, explanation: "HTML provides the structure and meaning of web page content.", lesson: "Computing" },
  { text: "A computer's CPU stores files permanently when it is switched off.", answer: false, explanation: "Long term files are stored on persistent storage such as an SSD; the CPU processes instructions.", lesson: "Computing" },
  { text: "A router can forward data between different networks.", answer: true, explanation: "Routers move packets between networks using network addresses.", lesson: "Computing" },
  { text: "Binary uses the digits 0 through 9.", answer: false, explanation: "Binary uses only 0 and 1.", lesson: "Computing" },
  { text: "A monitor is an output device.", answer: true, explanation: "A monitor presents visual output from a computer.", lesson: "Computing" },
  { text: "A web browser is the same thing as a search engine.", answer: false, explanation: "A browser opens web pages; a search engine is a service used to find pages.", lesson: "Computing" },
  { text: "Sound travels through air as vibrations.", answer: true, explanation: "Sound is a mechanical wave caused by vibrations moving through a medium.", lesson: "Science" },
  { text: "Plants get most of their dry mass from soil.", answer: false, explanation: "Most plant dry mass comes from carbon dioxide fixed during photosynthesis.", lesson: "Science" },
  { text: "The heart pumps blood around the body.", answer: true, explanation: "The heart's contractions move blood through the circulatory system.", lesson: "Science" },
  { text: "Electrons have a positive electric charge.", answer: false, explanation: "Electrons have a negative electric charge; protons are positive.", lesson: "Science" },
  { text: "The Earth completes one orbit around the Sun in about one year.", answer: true, explanation: "One Earth orbit takes about 365.24 days.", lesson: "Science" },
  { text: "Humans normally have three lungs.", answer: false, explanation: "Humans normally have two lungs.", lesson: "Science" },
  { text: "The angles inside a triangle add up to 180 degrees in Euclidean geometry.", answer: true, explanation: "A triangle's interior angles sum to 180 degrees on a flat plane.", lesson: "Mathematics" },
  { text: "A prime number has exactly three positive factors.", answer: false, explanation: "A prime number greater than 1 has exactly two positive factors: 1 and itself.", lesson: "Mathematics" },
  { text: "The product of any number and zero is zero.", answer: true, explanation: "Zero times any number equals zero.", lesson: "Mathematics" },
  { text: "The square root of 81 is 8.", answer: false, explanation: "The principal square root of 81 is 9 because 9 × 9 = 81.", lesson: "Mathematics" },
  { text: "A right angle measures 90 degrees.", answer: true, explanation: "A right angle is one quarter turn, or 90 degrees.", lesson: "Mathematics" },
  { text: "Every rectangle has four sides of equal length.", answer: false, explanation: "A rectangle has four right angles; only a square requires all four sides to be equal.", lesson: "Mathematics" },
  { text: "A noun can name a person, place, thing, or idea.", answer: true, explanation: "Nouns name people, places, things, and ideas.", lesson: "English" },
  { text: "The word 'quickly' is usually an adjective.", answer: false, explanation: "'Quickly' is an adverb; 'quick' is the adjective.", lesson: "English" },
  { text: "A sentence usually begins with a capital letter in standard English.", answer: true, explanation: "Standard written English capitalises the first word of a sentence.", lesson: "English" },
  { text: "The plural of 'child' is 'childs'.", answer: false, explanation: "The standard plural of 'child' is 'children'.", lesson: "English" },
  { text: "A synonym is a word with a similar meaning to another word.", answer: true, explanation: "Synonyms have the same or similar meanings.", lesson: "English" },
  { text: "A direct question normally ends with a full stop.", answer: false, explanation: "A direct question normally ends with a question mark.", lesson: "English" },
  { text: "Abuja is the capital of Nigeria.", answer: true, explanation: "Abuja is Nigeria's capital city.", lesson: "Nigeria" },
  { text: "Nigeria is in East Africa.", answer: false, explanation: "Nigeria is in West Africa.", lesson: "Nigeria" },
  { text: "The naira is the currency of Nigeria.", answer: true, explanation: "Nigeria's currency is the naira.", lesson: "Nigeria" },
  { text: "The Niger River flows only through Nigeria.", answer: false, explanation: "The Niger River flows through several West African countries, including Nigeria.", lesson: "Nigeria" },
  { text: "Nigeria has a coastline on the Gulf of Guinea.", answer: true, explanation: "Nigeria's southern coast borders the Gulf of Guinea.", lesson: "Nigeria" },
  { text: "Lagos is the current capital of Nigeria.", answer: false, explanation: "Abuja is the current capital; Lagos was the former capital.", lesson: "Nigeria" },
];
