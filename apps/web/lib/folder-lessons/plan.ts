import type { LessonBlock } from "@semms/core";
import { calmCapitals, soundsLikeTitle } from "./titles.ts";

/**
 * Splits a study file into lessons with plain rules. No AI and no guessing: every word shown is the file's own,
 * and pages that would not survive as text are shown as pictures of the page.
 */
export type SourceLine = {
  text: string;
  /** Letter height. Only the comparison between lines matters. */
  size: number;
  bold?: boolean;
  /** Empty space above the line, in line heights. */
  gap?: number;
  /** Place on the page from 0 (top) to 1 (bottom). */
  top: number;
};
export type SourceFigure = { id: string; top: number };
export type SourcePage = {
  number: number;
  lines: SourceLine[];
  /** The page is shown as a picture. Its lines are only used to find headings. */
  picture: boolean;
  /** Pictures inside a page that is otherwise shown as text. */
  figures: SourceFigure[];
};
export type PlannedImage = { type: "image"; source: string; alt: string; caption?: string };
export type PlannedLesson = { title: string; from: number; to: number; blocks: (Exclude<LessonBlock, { type: "image" }> | PlannedImage)[] };

const MAX_WORDS = 1600;
const MAX_PICTURES = 8;
const MIN_WORDS = 120;
const MAX_PARAGRAPH = 520;
const BULLET = /^(?:[•●▪■◦○‣⁃∙·➢➤✓❖*–-]|\(?(?:\d{1,2}|[a-z]|[ivx]{1,4})[.)])\s+/i;
const PLAIN_BULLET = /^[•●▪■◦○‣⁃∙·➢➤✓❖*–-]\s+/;

const letters = (text: string) => (text.match(/\p{L}/gu) ?? []).length;
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
const plain = (text: string) => text.toLowerCase().replace(/\d+/g, "#").replace(/[^\p{L}#]+/gu, " ").trim();

/** Removes titles and page numbers that repeat at the edge of the pages. */
export function dropRepeats(pages: readonly SourcePage[]): SourcePage[] {
  const edge = (page: SourcePage) => page.lines.filter((line) => line.top < 0.1 || line.top > 0.9);
  const seen = new Map<string, number>();
  for (const page of pages) for (const text of new Set(edge(page).map((line) => plain(line.text)))) seen.set(text, (seen.get(text) ?? 0) + 1);
  const often = Math.max(3, pages.length * 0.3);
  return pages.map((page) => {
    const edges = new Set(edge(page));
    return { ...page, lines: page.lines.filter((line) => {
      if (!edges.has(line)) return true;
      const text = plain(line.text);
      return text !== "" && text !== "#" && text !== "page #" && text !== "page # of #" && (seen.get(text) ?? 0) < often;
    }) };
  });
}

function bodySize(pages: readonly SourcePage[]): number {
  const weight = new Map<number, number>();
  for (const page of pages) for (const line of page.lines) {
    const size = Math.round(line.size * 2) / 2;
    weight.set(size, (weight.get(size) ?? 0) + line.text.length);
  }
  return [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
}

export function isHeading(line: SourceLine, body: number, fromPicture: boolean): boolean {
  const text = line.text.trim();
  if (text.length < 3 || text.length > 110 || letters(text) < 3 || letters(text) < text.replace(/^[\d.\s]+/, "").length * 0.55) return false;
  if (/[,;]$/.test(text) || PLAIN_BULLET.test(text) || wordCount(text) > 14 || /^(figure|fig\.?|table|source)\s*\d*/i.test(text)) return false;
  if (/^\p{Ll}/u.test(text)) return false;
  if (line.size >= body * (fromPicture ? 1.3 : 1.15)) return !/[.]$/.test(text) || wordCount(text) < 8;
  // Same size as the text: only a short bold line standing alone, never in a picture where weight is unknown.
  return !fromPicture && Boolean(line.bold) && !/[.:]$/.test(text) && (line.gap ?? 0) > 0.4 && line.size >= body * 0.95;
}

type Part =
  | { kind: "heading"; text: string; size: number; page: number; top: number }
  | { kind: "line"; line: SourceLine; page: number }
  | { kind: "picture"; page: number }
  | { kind: "figure"; id: string; page: number };

function readParts(pages: readonly SourcePage[], body: number): Part[] {
  const parts: Part[] = [];
  for (const page of pages) {
    const pictureBody = page.picture ? bodySize([page]) : body;
    let heading: Extract<Part, { kind: "heading" }> | null = null;
    const found: Part[] = [];
    const figures = [...page.figures].sort((a, b) => a.top - b.top);
    for (const line of page.lines) {
      while (figures.length && figures[0]!.top < line.top) { found.push({ kind: "figure", id: figures.shift()!.id, page: page.number }); heading = null; }
      if (isHeading(line, page.picture ? pictureBody : body, page.picture)) {
        const size = page.picture ? (line.size / pictureBody) * body : line.size;
        // A long heading can run over two lines.
        if (heading && Math.abs(heading.size - size) < size * 0.08 && (line.gap ?? 0) < 0.8 && heading.text.length + line.text.length < 110) heading.text += ` ${line.text.trim()}`;
        else found.push(heading = { kind: "heading", text: line.text.trim(), size, page: page.number, top: line.top });
      } else { heading = null; if (!page.picture) found.push({ kind: "line", line, page: page.number }); }
    }
    for (const figure of figures) found.push({ kind: "figure", id: figure.id, page: page.number });
    if (page.picture) {
      // The picture holds everything on the page, so its headings only mark where lessons may start.
      const first = found.find((part) => part.kind === "heading");
      if (first?.kind === "heading") parts.push({ ...first, top: first.top });
      parts.push({ kind: "picture", page: page.number });
    } else parts.push(...found);
  }
  return parts;
}

const partWords = (parts: readonly Part[]) => parts.reduce((sum, part) => sum + (part.kind === "line" ? wordCount(part.line.text) : 0), 0);
const partPictures = (parts: readonly Part[]) => parts.filter((part) => part.kind === "picture").length;
/** One page picture counts like a page of text. */
const weightOf = (parts: readonly Part[]) => partWords(parts) + partPictures(parts) * (MAX_WORDS / MAX_PICTURES) + parts.filter((part) => part.kind === "figure").length * 40;

/** The largest heading size that appears often enough to divide the file into sensible lessons. */
function lessonHeadingSize(parts: readonly Part[]): number | null {
  const sizes = parts.flatMap((part) => (part.kind === "heading" ? [part.size] : [])).sort((a, b) => b - a);
  if (!sizes.length) return null;
  const wanted = Math.max(2, Math.round(weightOf(parts) / MAX_WORDS));
  for (const size of sizes) {
    const cut = size * 0.96;
    if (sizes.filter((other) => other >= cut).length >= wanted) return cut;
  }
  return sizes.at(-1)! * 0.96;
}

function cutLong(title: string, parts: Part[]): { title: string; parts: Part[] }[] {
  if (weightOf(parts) <= MAX_WORDS * 1.35) return [{ title, parts }];
  const pieces: Part[][] = [];
  let piece: Part[] = [];
  const target = weightOf(parts) / Math.ceil(weightOf(parts) / MAX_WORDS);
  for (const [n, part] of parts.entries()) {
    const weight = weightOf(piece);
    const previous = parts[n - 1];
    const goodPlace = part.kind === "heading" || part.kind === "picture" || (previous !== undefined && previous.page !== part.page);
    if (piece.length && ((weight >= target * 0.8 && part.kind === "heading") || (weight >= target && goodPlace)) && weightOf(parts.slice(n)) >= MIN_WORDS) { pieces.push(piece); piece = []; }
    piece.push(part);
  }
  pieces.push(piece);
  return pieces.map((found, n) => {
    const first = found[0];
    const own = first?.kind === "heading" && n > 0 ? tidyTitle(first.text) : null;
    return { title: own ?? (n ? `${title} (part ${n + 1})` : title), parts: found };
  });
}

export function tidyTitle(text: string): string {
  const cleaned = text.replace(/^(?:chapter|unit|module|lecture|week|topic|section)?\s*\d+(?:\.\d+)*\s*[.:)–-]?\s+(?=\p{L})/iu, "").replace(/\s+/g, " ").trim();
  const title = cleaned.length >= 3 ? cleaned : text.trim();
  return calmCapitals(title).slice(0, 200);
}

function splitParagraph(text: string): string[] {
  if (text.length <= MAX_PARAGRAPH) return [text];
  const sentences = text.split(/(?<=[.!?]["”’')\]]*)\s+/);
  const out: string[] = [];
  for (const sentence of sentences) {
    const last = out.at(-1);
    if (last !== undefined && last.length + sentence.length < MAX_PARAGRAPH) out[out.length - 1] = `${last} ${sentence}`;
    else out.push(sentence);
  }
  return out;
}

function buildBlocks(title: string, parts: readonly Part[], topic: string): PlannedLesson["blocks"] {
  const blocks: PlannedLesson["blocks"] = [];
  let paragraph = "";
  let items: string[] = [];
  let lastWidth = 0;
  const endParagraph = () => { if (paragraph.trim()) blocks.push(...splitParagraph(paragraph.trim()).map((text) => ({ type: "paragraph" as const, text }))); paragraph = ""; };
  const endList = () => { if (items.length) blocks.push({ type: "list", items }); items = []; };
  const join = (before: string, next: string) => (/\p{L}-$/u.test(before) && /^\p{Ll}/u.test(next) ? before.slice(0, -1) + next : `${before} ${next}`);
  const widest = Math.max(1, ...parts.map((part) => (part.kind === "line" ? part.line.text.length : 0)));

  for (const [n, part] of parts.entries()) {
    if (part.kind !== "line") {
      endParagraph(); endList();
      if (part.kind === "heading") {
        const own = tidyTitle(part.text);
        const picture = parts[n + 1];
        // A page picture already shows its own heading.
        if ((n > 0 || own !== title) && picture?.kind !== "picture") blocks.push({ type: "heading", level: 2, text: own });
      } else if (part.kind === "picture") blocks.push({ type: "image", source: `page-${part.page}`, alt: `Page ${part.page} of ${topic}`, caption: `Page ${part.page}` });
      else blocks.push({ type: "image", source: part.id, alt: `Picture from page ${part.page} of ${topic}` });
      lastWidth = 0;
      continue;
    }
    const text = part.line.text.trim();
    if (BULLET.test(text)) { endParagraph(); items.push(text.replace(PLAIN_BULLET, "")); lastWidth = text.length; continue; }
    const newParagraph = (part.line.gap ?? 0) > 0.75 || (lastWidth > 0 && lastWidth < widest * 0.6 && /[.!?:]$/.test(paragraph || items.at(-1) || ""));
    if (items.length && !newParagraph) items[items.length - 1] = join(items.at(-1)!, text);
    else { if (items.length) endList(); if (newParagraph) endParagraph(); paragraph = paragraph ? join(paragraph, text) : text; }
    lastWidth = text.length;
  }
  endParagraph(); endList();
  // A heading with nothing under it says nothing.
  return blocks.filter((block, n) => block.type !== "heading" || (blocks[n + 1] && blocks[n + 1]!.type !== "heading"));
}

/** The document's own title: the largest heading on its first pages. Null when there is none worth showing. */
export function documentTitle(source: readonly SourcePage[]): string | null {
  const first = source.slice(0, 3);
  const body = bodySize(source);
  const headings = first.flatMap((page) => page.lines.filter((line) => isHeading(line, page.picture ? bodySize([page]) : body, page.picture)))
    .map((line) => ({ size: line.size, title: tidyTitle(line.text) }))
    .filter(({ title }) => soundsLikeTitle(title) && !/\b(?:university|faculty|department|college|school) of\b|^(?:table of )?contents$|^(?:preface|introduction|abstract|objectives?|references)$/i.test(title));
  return headings.sort((a, b) => b.size - a.size)[0]?.title ?? null;
}

export function planLessons(source: readonly SourcePage[], topic: string): PlannedLesson[] {
  const pages = dropRepeats(source);
  const body = bodySize(pages.filter((page) => !page.picture));
  const parts = readParts(pages, body);
  const cut = lessonHeadingSize(parts);

  const sections: { title: string; parts: Part[] }[] = [];
  for (const part of parts) {
    if (part.kind === "heading" && cut !== null && part.size >= cut) sections.push({ title: tidyTitle(part.text), parts: [part] });
    else if (sections.length) sections.at(-1)!.parts.push(part);
    else sections.push({ title: topic, parts: [part] });
  }
  // A picture page whose new heading starts lower down also ends the lesson before it.
  for (let n = 1; n < sections.length; n += 1) {
    const [heading, picture] = sections[n]!.parts;
    if (heading?.kind === "heading" && picture?.kind === "picture" && heading.top > 0.35) sections[n - 1]!.parts.push(picture);
  }

  const joined: typeof sections = [];
  for (const section of sections) {
    const last = joined.at(-1);
    const tiny = weightOf(section.parts) < MIN_WORDS;
    const lastTiny = last !== undefined && weightOf(last.parts) < MIN_WORDS;
    if (last && (tiny || lastTiny) && weightOf(last.parts) + weightOf(section.parts) <= MAX_WORDS * 1.35) {
      // A lone line before the first real heading should not name the lesson.
      if (lastTiny && !tiny) last.title = section.title;
      last.parts.push(...section.parts);
    } else joined.push({ ...section, parts: [...section.parts] });
  }

  return joined.flatMap((section) => cutLong(section.title, section.parts)).flatMap((section) => {
    const blocks = buildBlocks(section.title, section.parts, topic);
    if (!blocks.length) return [];
    const numbers = section.parts.map((part) => part.page);
    return [{ title: section.title, from: Math.min(...numbers), to: Math.max(...numbers), blocks }];
  });
}
