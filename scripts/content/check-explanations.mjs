// Usage: node check-explanations.mjs batch.json
// batch.json: [{ "id", "options": [{ "id", "text" }], "reasons": { "<option id>": "..." }, "skip": "why the keyed answer looks wrong" }]
import fs from "node:fs";
const norm = s => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const items = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const bad = [], skipped = [];
for (const q of items) {
  if (q.skip) { skipped.push(`${q.id}: ${q.skip}`); continue; }
  const seen = new Set();
  for (const o of q.options) {
    const r = String(q.reasons?.[o.id] ?? "").trim(), a = norm(o.text), e = norm(r);
    const fail = why => bad.push(`${q.id} / ${o.id}: ${why}`);
    if (!r) { fail("missing reason"); continue; }
    const words = r.split(/\s+/).length;
    if (words < 4) fail("under 4 words");
    if (words > 25) fail("over 25 words");
    if (e === a || (a && (e.includes(a) && e.length <= a.length * 1.3 + 15 || a.includes(e)))) fail("repeats the option");
    const prompt = norm(q.prompt);
    if (prompt && (e.includes(prompt) || prompt.includes(e))) fail("repeats the question");
    if (seen.has(e)) fail("same reason as another option");
    seen.add(e);
  }
}
console.log(JSON.stringify({ questions: items.length, skipped, failures: bad }, null, 2));
process.exit(bad.length || !items.length ? 1 : 0);
