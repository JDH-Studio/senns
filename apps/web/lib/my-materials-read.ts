import { readFile, UnreadableFile } from "@/lib/folder-lessons/read-file";
import { MAX_LETTERS, MAX_PAGES, MAX_PICTURES, MAX_REQUEST, type SentPage } from "./my-materials";

export { UnreadableFile };
const kinds = /\.(?:pdf|docx|txt)$/i;
const photos = /\.(?:jpe?g|png|webp)$/i;

/** Says what is wrong with a choice of files, or null when it can be used. */
export function fileProblem(files: readonly { name: string; size: number }[]): string | null {
  const documents = files.filter((file) => kinds.test(file.name));
  if (files.some((file) => !kinds.test(file.name) && !photos.test(file.name))) return "Use a PDF, a Word file (.docx) or photos. Save a PowerPoint or an old .doc file as a PDF first.";
  if (documents.length > 1 || (documents.length && files.length > 1)) return "Add one PDF or Word file at a time, or only photos.";
  if (files.length > MAX_PICTURES) return `Add up to ${MAX_PICTURES} photos at a time.`;
  if (files.some((file) => file.size > 60_000_000)) return "This file is too big. Use one under 60 MB.";
  return null;
}

/** Reads the notes on the student's own device. The file itself is never sent, only its words and small pictures of pages without words. */
export async function readNotes(files: readonly File[], signal: AbortSignal, onPage: (done: number, total: number) => void): Promise<SentPage[]> {
  const pages: SentPage[] = [];
  let letters = 0;
  let sent = 0;
  let pictures = 0;
  const addPicture = async (page: number, make: () => Promise<Blob>, text?: string) => {
    const picture = await toBase64(await make());
    sent += picture.length;
    pictures += 1;
    if (sent > MAX_REQUEST - 400_000) throw new UnreadableFile("These pages are too big to send together. Add fewer photos or pages.");
    pages.push({ page, picture, ...(text ? { text } : {}) });
  };
  for (const [index, file] of files.entries()) {
    const read = await readFile(file, signal, (done, total) => {
      if (total > MAX_PAGES) throw new UnreadableFile(`This file has ${total} pages. Use up to ${MAX_PAGES}, such as one chapter.`);
      onPage(done, total);
    }, false);
    try {
      if (read.pages.length > MAX_PAGES) throw new UnreadableFile(`This file is about ${read.pages.length} pages long. Use up to ${MAX_PAGES}, such as one chapter.`);
      const texts = read.pages.map((page) => page.lines.map((line) => line.text).join("\n").trim());
      const wordless = read.pages.filter((_, n) => !texts[n]).length;
      if (wordless > MAX_PICTURES) throw new UnreadableFile(`This file has ${wordless} scanned pages. Use up to ${MAX_PICTURES} scanned pages at a time.`);
      let spare = MAX_PICTURES - wordless;
      for (const [n, page] of read.pages.entries()) {
        signal.throwIfAborted();
        const number = files.length > 1 ? index + 1 : page.number;
        const text = texts[n]!;
        letters += text.length;
        // Formulas and tables come out scrambled as text, so a picture goes along while there is room.
        const helps = page.picture && spare > 0;
        if (text && helps) spare -= 1;
        if (!text || helps) await addPicture(number, () => read.picture(files.length > 1 || photos.test(file.name) ? "page-1" : `page-${page.number}`), text);
        else pages.push({ page: number, text });
      }
    } finally { await read.close(); }
    if (files.length > 1) onPage(index + 1, files.length);
  }
  if (letters > MAX_LETTERS) throw new UnreadableFile("These notes are too long for one lesson. Use one chapter or topic at a time.");
  if (!pictures && letters < 300) throw new UnreadableFile("There are too few words here to make a lesson.");
  return pages;
}

function toBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new UnreadableFile("A page could not be read."));
    reader.readAsDataURL(blob);
  });
}
