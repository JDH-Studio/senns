import type { SourceFigure, SourceLine, SourcePage } from "./plan";

/** Everything here runs in the admin's own browser. Files are read locally and no outside service is used. */
export type ReadFile = {
  pages: SourcePage[];
  /** Makes the picture of a page, or of one picture inside a page, ready to send. */
  picture: (source: string) => Promise<Blob>;
  close: () => Promise<void>;
};
type Recognise = (canvas: HTMLCanvasElement) => Promise<SourceLine[]>;

const PICTURE_WIDTH = 1100;
const QUALITY = 0.72;
/** Fonts that hold formulas. Their letters come out scrambled as text. */
const FORMULA_FONT = /math|symbol|cmmi|cmsy|cmex|msam|msbm|stix|euclid|mtextra/i;

export class UnreadableFile extends Error {}

function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

async function toPicture(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
  canvas.width = 0; // Frees the memory at once.
  // Some browsers cannot write WebP and quietly give a PNG.
  if (!blob || blob.type !== "image/webp") throw new UnreadableFile("This browser can't prepare pictures. Use Chrome or Edge.");
  return blob;
}

let recogniser: Promise<Recognise> | null = null;
let stopRecogniser: (() => Promise<unknown>) | null = null;

/** Free text recognition from the app's own copy of Tesseract. It loads only when a file has picture pages. */
function getRecogniser(): Promise<Recognise> {
  recogniser ??= (async () => {
    const { createWorker, OEM } = await import("tesseract.js");
    const base = `${window.location.origin}/reader`;
    const worker = await createWorker("eng", OEM.LSTM_ONLY, { workerPath: `${base}/ocr-worker.min.js`, corePath: base, langPath: base, workerBlobURL: false });
    stopRecogniser = () => worker.terminate();
    return async (canvas) => {
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
      const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));
      return lines.filter((line) => line.confidence > 60 && line.text.trim()).map((line, n) => {
        const before = lines[n - 1];
        const height = Math.max(1, line.rowAttributes?.rowHeight || line.bbox.y1 - line.bbox.y0);
        return { text: line.text.trim(), size: height, top: line.bbox.y0 / canvas.height, gap: before ? Math.max(0, line.bbox.y0 - before.bbox.y1) / height : 1 };
      });
    };
  })();
  recogniser.catch(() => { recogniser = null; });
  return recogniser;
}

export async function closeRecogniser() {
  const stop = stopRecogniser;
  recogniser = null;
  stopRecogniser = null;
  await stop?.();
}

type TextPiece = { str: string; transform: number[]; width: number; height: number; fontName: string; hasEOL: boolean };

const RAISED = new Map([..."0123456789+-−=()n"].map((letter, n) => [letter, [..."⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁼⁽⁾ⁿ"][n]!]));
const LOWERED = new Map([..."0123456789+-−=()aeoxn"].map((letter, n) => [letter, [..."₀₁₂₃₄₅₆₇₈₉₊₋₋₌₍₎ₐₑₒₓₙ"][n]!]));

/**
 * Joins the pieces of a PDF page into lines, in the order the author wrote them.
 * `stacked` means parts sit above each other, as in fractions. Read as plain text, ½ would become 12, so such a
 * page must be shown as a picture.
 */
export function joinLines(items: readonly TextPiece[], pageHeight: number, bold: (font: string) => boolean): { lines: SourceLine[]; table: boolean; stacked: boolean } {
  type Row = { text: string; size: number; y: number; right: number; bold: number; letters: number; gaps: number };
  const rows: Row[] = [];
  let row: Row | null = null;
  let stacked = false;
  for (const item of items) {
    if (!item.str) continue;
    let text = item.str;
    const size = Math.hypot(item.transform[2]!, item.transform[3]!) || item.height || 10;
    const [x, y] = [item.transform[4]!, item.transform[5]!];
    const lift = row ? (y - row.y) / Math.max(row.size, size) : 0;
    const follows = row !== null && Math.abs(lift) < 0.85 && x >= row.right - size * 1.5;
    let small = false;
    if (row && follows && text.trim()) {
      small = size < row.size * 0.85;
      // Small parts over each other are a small fraction.
      if (small && x < row.right - size * 0.3) stacked = true;
      if (Math.abs(lift) > 0.12 && Math.abs(lift) < 0.6 && small) {
        // Powers and the small numbers in chemical formulas: 10²², H₂O. Words such as "th" in 4th stay as they are.
        const letters = lift > 0 ? RAISED : LOWERED;
        if ([...text.trim()].every((letter) => letters.has(letter))) text = [...text.trim()].map((letter) => letters.get(letter)).join("");
        else if (!/^(?:st|nd|rd|th|[*†‡®©]|TM|™)$/i.test(text.trim())) stacked = true;
      } else if (Math.abs(lift) > 0.12) stacked = true;
    } else if (row && !follows && text.trim() && Math.abs(lift) > 0.12 && Math.abs(lift) < 0.85 && x < row.right) stacked = true;
    if (row && follows && Math.abs(lift) < 0.6) {
      const space = x - row.right;
      if (space > row.size * 1.6 && text.trim()) row.gaps += 1;
      if (space > size * 0.12 && !small && !row.text.endsWith(" ") && !text.startsWith(" ")) row.text += " ";
      row.text += text;
      if (text.trim().length > 2 && size > row.size) { row.size = size; row.y = y; }
    } else {
      if (!text.trim()) continue;
      row = { text, size, y, right: x, bold: 0, letters: 0, gaps: 0 };
      rows.push(row);
    }
    row.right = x + item.width;
    row.letters += text.length;
    if (bold(item.fontName)) row.bold += text.length;
  }
  let run = 0;
  let table = false;
  for (const item of rows) { run = item.gaps >= 2 ? run + 1 : 0; if (run >= 3) table = true; }
  return {
    table, stacked,
    lines: rows.map((item, n) => {
      const before = rows[n - 1];
      const drop = before ? before.y - item.y : 0;
      return {
        text: item.text.replace(/\s+/g, " ").trim(), size: item.size, bold: item.bold > item.letters * 0.8,
        top: Math.min(1, Math.max(0, 1 - (item.y + item.size) / pageHeight)),
        // Lines normally sit about 1.4 letter heights apart. A jump upwards is a new column.
        gap: before ? (drop < 0 ? 0 : Math.max(0, drop / item.size - 1.45)) : 1,
      };
    }).filter((line) => line.text),
  };
}

async function readPdf(file: File, signal: AbortSignal, onPage: (done: number, total: number) => void, recognise: boolean): Promise<ReadFile> {
  const pdfjs = await import("pdfjs-dist");
  const base = `${window.location.origin}/reader`;
  pdfjs.GlobalWorkerOptions.workerSrc = `${base}/pdf.worker.min.mjs`;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer(), wasmUrl: `${base}/wasm/`, standardFontDataUrl: `${base}/standard_fonts/`, cMapUrl: `${base}/cmaps/`, cMapPacked: true });
  let pdf: Awaited<typeof task.promise>;
  try { pdf = await task.promise; } catch (cause) {
    throw new UnreadableFile(cause instanceof Error && cause.name === "PasswordException" ? "This file is locked with a password." : "This file is damaged or is not a real PDF.");
  }
  const { OPS, Util } = pdfjs;
  const boxes = new Map<string, { page: number; box: [number, number, number, number] }>();

  const draw = async (number: number, box?: [number, number, number, number]) => {
    const page = await pdf.getPage(number);
    const natural = page.getViewport({ scale: 1 });
    const width = box ? box[2] - box[0] : natural.width;
    const scale = Math.min(PICTURE_WIDTH / width, box ? 3 : 4);
    const viewport = page.getViewport({ scale, offsetX: box ? -box[0] * scale : 0, offsetY: box ? -box[1] * scale : 0 });
    const canvas = newCanvas(width * scale, (box ? box[3] - box[1] : natural.height) * scale);
    await page.render({ canvas, viewport, background: "#ffffff" }).promise;
    page.cleanup();
    return canvas;
  };

  const pages: SourcePage[] = [];
  try {
    for (let number = 1; number <= pdf.numPages; number += 1) {
      signal.throwIfAborted();
      const page = await pdf.getPage(number);
      const view = page.getViewport({ scale: 1 });
      const [content, work] = await Promise.all([page.getTextContent(), page.getOperatorList()]);
      const items = content.items.filter((item) => "str" in item) as TextPiece[];
      const fonts = new Map<string, string>();
      for (const { fontName } of items) if (!fonts.has(fontName)) {
        let name = "";
        try { name = (page.commonObjs.get(fontName) as { name?: string } | null)?.name ?? ""; } catch { /* The font was not needed for drawing. */ }
        fonts.set(fontName, name);
      }
      const letters = items.reduce((sum, item) => sum + item.str.trim().length, 0);
      const formula = items.reduce((sum, item) => sum + (FORMULA_FONT.test(fonts.get(item.fontName) ?? "") && !/^[•·\s]*$/.test(item.str) ? item.str.trim().length : 0), 0);
      const odd = items.reduce((sum, item) => sum + (item.str.match(/[\uE000-\uF8FF\uFFFD\u0000-\u0008]/g)?.length ?? 0), 0);
      const { lines, table, stacked } = joinLines(items, view.height, (font) => /bold|black|heavy|semibold/i.test(fonts.get(font) ?? ""));

      // Follow the drawing steps to learn where the pictures are and how much is drawn with lines.
      const figures: SourceFigure[] = [];
      let covered = 0;
      let shapes = 0;
      let matrix: number[] = [1, 0, 0, 1, 0, 0];
      const saved: number[][] = [];
      work.fnArray.forEach((step, n) => {
        const values = work.argsArray[n] as unknown[] | null;
        if (step === OPS.save) saved.push(matrix);
        else if (step === OPS.restore) matrix = saved.pop() ?? [1, 0, 0, 1, 0, 0];
        else if (step === OPS.transform) matrix = Util.transform(matrix, values as number[]);
        else if (step === OPS.paintFormXObjectBegin) { saved.push(matrix); if (Array.isArray(values?.[0])) matrix = Util.transform(matrix, values[0] as number[]); }
        else if (step === OPS.paintFormXObjectEnd) matrix = saved.pop() ?? matrix;
        else if (step === OPS.constructPath || step === OPS.shadingFill) shapes += 1;
        else if (step === OPS.paintImageXObject || step === OPS.paintInlineImageXObject || step === OPS.paintImageMaskXObject) {
          const all = Util.transform(view.transform, matrix);
          const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [all[0]! * x! + all[2]! * y! + all[4]!, all[1]! * x! + all[3]! * y! + all[5]!]);
          const xs = corners.map((point) => Math.min(view.width, Math.max(0, point[0]!)));
          const ys = corners.map((point) => Math.min(view.height, Math.max(0, point[1]!)));
          const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
          const area = ((box[2] - box[0]) * (box[3] - box[1])) / (view.width * view.height);
          covered += area;
          // Small pictures are logos, bullets and lines.
          if (area > 0.02 && box[2] - box[0] > 60 && box[3] - box[1] > 40) {
            const id = `figure-${number}-${figures.length + 1}`;
            boxes.set(id, { page: number, box });
            figures.push({ id, top: box[1] / view.height });
          }
        }
      });
      page.cleanup();

      const blank = letters < 20 && !figures.length && shapes < 5 && covered < 0.02;
      const scanned = letters < 150 && covered > 0.35;
      const picture = !blank && (scanned || formula > letters * 0.02 || odd > letters * 0.01 || table || stacked || shapes > 60 || figures.length > 6);
      if (!blank) {
        let found = lines;
        if (scanned && !recognise) found = [];
        else if (scanned) {
          const canvas = await draw(number);
          found = await (await getRecogniser())(canvas);
          canvas.width = 0;
        }
        pages.push({ number, lines: found, picture, figures: picture ? [] : figures });
      }
      onPage(number, pdf.numPages);
    }
  } catch (error) { await task.destroy(); throw error; }

  return {
    pages,
    picture: async (source) => {
      const figure = boxes.get(source);
      return toPicture(await (figure ? draw(figure.page, figure.box) : draw(Number(source.replace("page-", "")))));
    },
    close: () => task.destroy(),
  };
}

/** Word and text files have no pages, so their text is cut into pieces of about a page. */
function textPages(lines: SourceLine[]): SourcePage[] {
  const pages: SourcePage[] = [];
  let length = Infinity;
  for (const line of lines) {
    if (length > 2800) { pages.push({ number: pages.length + 1, lines: [], picture: false, figures: [] }); length = 0; }
    pages.at(-1)!.lines.push(line);
    length += line.text.length;
  }
  return pages;
}

async function readWord(file: File): Promise<ReadFile> {
  const mammoth = (await import("mammoth")).default;
  const images = new Map<string, Blob>();
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, {
    convertImage: mammoth.images.imgElement(async (image) => {
      const id = `figure-1-${images.size + 1}`;
      images.set(id, new Blob([await image.readAsArrayBuffer()], { type: image.contentType }));
      return { src: id };
    }),
  });
  const page = new DOMParser().parseFromString(value, "text/html");
  const pages: SourcePage[] = [];
  let length = Infinity;
  const add = (line: SourceLine | null, figure?: string) => {
    if (length > 2800) { pages.push({ number: pages.length + 1, lines: [], picture: false, figures: [] }); length = 0; }
    const last = pages.at(-1)!;
    const top = 0.1 + last.lines.length * 0.0001;
    if (line) { last.lines.push({ ...line, top }); length += line.text.length; }
    if (figure) last.figures.push({ id: figure, top: top - 0.00005 });
  };
  for (const element of page.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,tr")) {
    if (element.tagName !== "TR" && element.closest("tr")) continue;
    const text = (element.tagName === "TR" ? [...element.children].map((cell) => cell.textContent?.trim()).join(" | ") : [...element.childNodes].filter((node) => !["UL", "OL"].includes(node.nodeName)).map((node) => node.textContent).join("")).replace(/\s+/g, " ").trim();
    const level = /^H(\d)$/.exec(element.tagName)?.[1];
    if (text) add({ text: element.tagName === "LI" ? `• ${text}` : text, size: level ? 22 - Number(level) * 2 : 10, gap: element.tagName === "LI" ? 0 : 1, top: 0.5, bold: element.children.length === 1 && element.firstElementChild?.tagName === "STRONG" && element.firstElementChild.textContent?.trim() === text });
    for (const image of element.querySelectorAll("img")) add(null, image.getAttribute("src")!);
  }
  return {
    pages,
    picture: async (source) => {
      const bitmap = await createImageBitmap(images.get(source)!).catch(() => { throw new UnreadableFile("A picture in this Word file can't be shown. Save the file as a PDF and use that."); });
      const scale = Math.min(1, PICTURE_WIDTH / bitmap.width);
      const canvas = newCanvas(bitmap.width * scale, bitmap.height * scale);
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return toPicture(canvas);
    },
    close: async () => undefined,
  };
}

async function readImage(file: File, recognise: boolean): Promise<ReadFile> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new UnreadableFile("This picture could not be opened."); });
  const paint = () => {
    const scale = Math.min(1, PICTURE_WIDTH / bitmap.width);
    const canvas = newCanvas(bitmap.width * scale, bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
  const lines = recognise ? await (await getRecogniser())(paint()) : [];
  return { pages: [{ number: 1, lines, picture: true, figures: [] }], picture: () => toPicture(paint()), close: async () => bitmap.close() };
}

/** With `recognise` off, pages without typed text come back as pictures only and no text recognition is loaded. */
export async function readFile(file: File, signal: AbortSignal, onPage: (done: number, total: number) => void, recognise = true): Promise<ReadFile> {
  const kind = file.name.split(".").pop()!.toLowerCase();
  if (kind === "pdf") return readPdf(file, signal, onPage, recognise);
  if (kind === "docx") return readWord(file).catch((error) => { throw error instanceof UnreadableFile ? error : new UnreadableFile("This Word file could not be opened."); });
  if (kind === "txt") {
    const text = (await file.text()).replace(/\r\n?/g, "\n");
    let empty = true;
    const lines = text.split("\n").flatMap((line) => {
      if (!line.trim()) { empty = true; return []; }
      const found = { text: line.trim(), size: 10, gap: empty ? 1 : 0, top: 0.5 };
      empty = false;
      return [found];
    });
    return { pages: textPages(lines), picture: () => Promise.reject(new UnreadableFile("No pictures.")), close: async () => undefined };
  }
  return readImage(file, recognise);
}
