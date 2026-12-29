import type { LessonBlock } from "@semms/core";

/** `pause` is the quiet, in milliseconds, after the piece. */
export type SpokenPart = { page: number; text: string; pause: number };

const greek = "alpha|beta|gamma|delta|epsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|chi|psi|omega";
const functions: Record<string, string> = { sin: "sine", cos: "cos", tan: "tan", ln: "the natural log of", log: "log", exp: "e to the", lim: "the limit of", int: "the integral of", sum: "the sum of" };
const small = "₀₁₂₃₄₅₆₇₈₉";

/** Turns maths and marks into words, so the voice does not read out symbols or skip them. */
export function spokenText(raw: string): string {
  let text = raw
    .replace(/\\[()[\]]|\$\$|\$/g, " ")
    .replace(/\\(?:left|right)(?![a-z])/g, "").replace(/\\q?quad\b|\\[,;:!]|\\ /g, " ")
    .replace(/\\var(?=epsilon|phi|theta)/g, "\\").replace(/\\(?:c|l)?dots(?![a-z])/g, " and so on ").replace(/\\partial(?![a-z])/g, " partial ")
    .replace(/\\circ\b|°/g, "°").replace(/\^\{?\s*°\s*\}?/g, " degrees ").replace(/°C\b/g, " degrees Celsius").replace(/°/g, " degrees ")
    .replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, " $1 ")
    .replace(/\\vec\s*\{?(\w)\}?/g, " vector $1 ").replace(/\\hat\s*\{?(\w)\}?/g, " $1 hat ")
    // Powers and subscripts go first, so that no braces are left inside a fraction or a root.
    .replace(/\^\{?\s*2\s*\}?(?!\d)|²/g, " squared ").replace(/\^\{?\s*3\s*\}?(?!\d)|³/g, " cubed ")
    .replace(/\^\{\s*[-−]\s*(\w+)\s*\}|\^[-−](\w+)/g, " to the power minus $1$2 ").replace(/\^\{([^{}]*)\}|\^(\w+)/g, " to the power $1$2 ")
    .replace(/_\{([^{}]*)\}|_(\w)\b/g, " $1$2 ").replace(/[₀-₉]+/g, (digits) => ` ${[...digits].map((digit) => small.indexOf(digit)).join("")} `);
  // Inner fractions and roots first, until none are left.
  for (let before = ""; before !== text;) {
    before = text;
    text = text.replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " $1 over $2 ").replace(/\\(?:d|t)?frac\s*(\d)\s*(\d)/g, " $1 over $2 ")
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, " the square root of $1 ");
  }
  return text
    .replace(/\\(sin|cos|tan|ln|log|exp|lim|int|sum)(?![a-z])/g, (_, name: string) => ` ${functions[name]} `)
    .replace(/\\times|×/g, " times ").replace(/\\div|÷/g, " divided by ").replace(/\\cdot(?![a-z])|·/g, " times ")
    .replace(/\\leq?\b|≤/g, " is at most ").replace(/\\geq?\b|≥/g, " is at least ").replace(/\\neq\b|≠/g, " is not equal to ").replace(/\\approx\b|≈/g, " is about ")
    .replace(/\\(?:to|rightarrow|Rightarrow)\b|[→⇒]/g, " gives ").replace(/\\pm\b|±/g, " plus or minus ").replace(/\\infty\b|∞/g, " infinity ")
    .replace(new RegExp(`\\\\(${greek})\\b`, "gi"), " $1 ").replace(/Δ/g, " delta ").replace(/θ/g, " theta ")
    .replace(/\bm\/s\s*(?:squared)/g, " metres per second squared ").replace(/\bm\/s\b/g, " metres per second ")
    .replace(/\be\.g\./g, "for example").replace(/\bi\.e\./g, "that is").replace(/\bvs\.?(?=\s)/g, "versus")
    .replace(/(?<=[\w)}\s])=(?=[\s\w({\\-])/g, " equals ").replace(/(?<=[\w)}] )\+(?= ?[\w({\\])/g, " plus ")
    .replace(/\\[a-zA-Z]+|[{}\\*`#|]/g, " ")
    .replace(/\s+/g, " ").replace(/ ([.,;:?!])/g, "$1").trim();
}

/** A formula on its own, where every sign is maths. */
export function spokenFormula(raw: string): string {
  return spokenText(raw
    .replace(/\\int_\{?(\w+)\}?\^\{?(\w+)\}?/g, " the integral from $1 to $2 of ").replace(/_(\w)/g, " $1 ")
    .replace(/\|([^|]+)\|/g, " the size of $1 ").replace(/(?<=[\w)}])''/g, " double prime ").replace(/(?<=[\w)}])'/g, " prime ")
    .replace(/(?<![\^{_])[-−]/g, " minus ").replace(/\+/g, " plus ").replace(/=/g, " equals "));
}

/** Short pieces, because some phones stop a long reading after about 15 seconds. */
function pieces(text: string, limit = 220): string[] {
  const out: string[] = [];
  for (const sentence of text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+|$)/g) ?? []) {
    let rest = sentence.trim();
    while (rest.length > limit) {
      const cut = Math.max(rest.lastIndexOf(", ", limit), rest.lastIndexOf("; ", limit));
      const at = cut > 60 ? cut + 1 : rest.lastIndexOf(" ", limit) > 0 ? rest.lastIndexOf(" ", limit) : limit;
      out.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    const last = out.at(-1);
    // Joins "2." with "5 metres" and keeps very short sentences together.
    if (last && rest && last.length + rest.length < 90) out[out.length - 1] = `${last}${/\d\.$/.test(last) && /^\d/.test(rest) ? "" : " "}${rest}`;
    else if (rest) out.push(rest);
  }
  return out;
}

/** A sentence ending, so the voice drops its tone before the pause. */
const closed = (text: string) => !text || /[.!?:]$/.test(text) ? text : `${text}.`;

function blockTexts(block: LessonBlock): string[] {
  switch (block.type) {
    case "heading": return [closed(block.text)];
    case "paragraph": return [block.text];
    case "list": return block.items.map(closed);
    case "callout": return [closed(block.title ?? ""), block.text];
    // In our lessons the "reading" of a formula is a note about it, so the formula is said first.
    case "equation": return [closed(spokenFormula(block.expression)), block.reading ?? ""];
    case "worked_example": return [closed(block.title), block.problem,
      ...block.steps.flatMap((step) => [step.explanation, closed(step.reading ?? spokenFormula(step.calculation))]), `The answer is ${closed(block.answer_reading ?? spokenFormula(block.answer))}`];
    case "checkpoint": return ["A quick check.", block.question, "Think about it, then look at the answer on the page."];
    default: return [];
  }
}

/** The whole lesson as things to say, each with the page it belongs to. */
export function spokenLesson(title: string, steps: { blocks: LessonBlock[] }[]): SpokenPart[] {
  const parts: SpokenPart[] = [{ page: 0, text: closed(spokenText(title)), pause: 700 }];
  steps.forEach((step, page) => {
    for (const block of step.blocks) {
      const before = parts.length;
      for (const text of blockTexts(block)) {
        const spoken = spokenText(text);
        if (/[\p{L}\p{N}]/u.test(spoken)) for (const piece of pieces(spoken)) parts.push({ page, text: piece, pause: 0 });
      }
      const last = parts.length > before ? parts.at(-1) : undefined;
      if (last) last.pause = block.type === "heading" ? 600 : 350;
    }
  });
  return parts;
}

type Voice = { name: string; lang: string };

/** How good a voice is likely to sound, judged by its name and accent. Below zero means do not use it. */
function score(voice: Voice): number {
  const lang = voice.lang.replace("_", "-");
  if (!/^en\b/i.test(lang)) return -1;
  if (/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|espeak|eloquence/i.test(voice.name)) return -1;
  const accent = lang === "en-NG" ? 30 : lang === "en-GB" ? 20 : lang === "en-US" ? 10 : 5;
  const quality = /natural|neural/i.test(voice.name) ? 100 : /enhanced|premium|siri/i.test(voice.name) ? 80 : /google/i.test(voice.name) ? 40 : /compact/i.test(voice.name) ? 0 : 15;
  return quality + accent;
}

/** The best-sounding English voice the device has, or null to let the device choose. */
export function bestVoice<T extends Voice>(voices: readonly T[]): T | null {
  let best: T | null = null;
  for (const voice of voices) if (score(voice) >= 0 && (!best || score(voice) > score(best))) best = voice;
  return best;
}
