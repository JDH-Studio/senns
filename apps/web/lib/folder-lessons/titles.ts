/** Names that students see. A raw file name is never one of them. */

const ACRONYMS = new Set("DNA RNA ATP ADP HIV AIDS CPU RAM ROM SQL HTML CSS PHP XML UML GIS GPS ICT TCP IP OSI LAN WAN GNS GST CGPA UV IR NMR HPLC PCR ECG ERP SDLC IOT AI".split(" "));
const ROMAN = /^(?:I{1,3}|IV|VI{0,3}|IX|X{1,3})$/;
const CODE = /(?:^|\s)(?:AUE\s*)?[A-Z]{2,4}\s?\d{3,4}(?=\s|$)/g;
/** Words people add to file names that say nothing about the subject. */
const LEFTOVER = /[\s(\[]+(?:(?:final|edited|updated|latest|compressed|corrected|copy|new|draft|version|ver|v|rev|ocr|scan|scanned|print)(?:\s*\d+(?:\.\d+)*)?|copy\s+of|\(?\d{1,2}\)?|pdf|docx?|pptx?|txt|jpe?g|png|webp)[)\]\s]*$/i;
const EMPTY_WORDS = new Set("scan scanned scanner camscanner adobe img image images photo picture pic doc docs document file files untitled new whatsapp whats app dsc pdf page pages screenshot cam scanner note notes handout handouts material materials slide slides lecture lectures lesson course module unit chapter topic week part final copy draft version v am pm at of the and test print upload download microsoft word powerpoint presentation".split(" "));

/** ALL CAPITALS become an ordinary title, but DNA and World War II stay as they are. */
export function calmCapitals(title: string): string {
  if (title.length <= 6 || title !== title.toUpperCase() || !(/\p{L}{4}/u.test(title) || title.includes(" "))) return title;
  let first = true;
  return title.replace(/[\p{L}]+/gu, (word) => {
    const start = first;
    first = false;
    if (ACRONYMS.has(word) || (ROMAN.test(word) && !(start && word === "I"))) return word;
    return start ? word.charAt(0) + word.slice(1).toLowerCase() : word.toLowerCase();
  });
}

/** Does this read like the name of a subject, and not like "scan001" or "8f3a2c"? */
export function soundsLikeTitle(title: string): boolean {
  if (title.includes("_") || /\.(?:pdf|docx?|pptx?|txt|jpe?g|png|webp)$/i.test(title)) return false;
  const words = title.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  return words.some((word) => /^\p{L}{2,}$/u.test(word) && !EMPTY_WORDS.has(word) && /[aeiouyàâéèêëîïôûü]/.test(word) || ACRONYMS.has(word.toUpperCase()));
}

/** "CHM101_03-ATOMIC_structure_final_v2 (1).pdf" becomes "Atomic structure". Empty when nothing useful is left. */
export function titleFromFileName(name: string): string {
  let title = name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/%20/g, " ").replace(/_+/g, " ").replace(/\s+/g, " ").trim();
  // Hyphens and dots that stand where spaces should be.
  if (!title.includes(" ")) title = title.replace(/[-.]+/g, " ");
  title = title.replace(/(\p{Ll}{2})(\p{Lu}\p{Ll}{2})/gu, "$1 $2").replace(/^copy of\s+/i, "");
  title = title.replace(CODE, " ").replace(/\s+/g, " ").replace(/^[\s\-–—:.,)]+|[\s\-–—:.,(]+$/g, "");
  for (let before = ""; before !== title;) {
    before = title;
    title = title.replace(/^\d{1,3}(?:[\s.)\-–:]+)(?=\D)/, "").replace(/^(?:chapter|unit|module|lecture|week|topic|lesson)\s*\d+\s*[-–:.)]*\s*(?=\p{L})/iu, "");
    const shorter = title.replace(LEFTOVER, "").replace(/[\s\-–—:.,(]+$/, "");
    // "Physics 2" is a real name; only drop a last number that follows a leftover word or stands in brackets.
    if (/[\s]\d{1,2}$/.test(title) && !/\(\d{1,2}\)$/.test(title)) break;
    title = shorter;
  }
  title = calmCapitals(title.trim());
  if (!soundsLikeTitle(title)) return "";
  return (title.charAt(0).toUpperCase() + title.slice(1)).slice(0, 200);
}
