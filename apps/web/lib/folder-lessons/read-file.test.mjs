import assert from "node:assert/strict";
import { test } from "node:test";
import { joinLines } from "./read-file.ts";

const piece = (str, x, y, size = 10) => ({ str, transform: [size, 0, 0, size, x, y], width: str.length * size * 0.5, height: size, fontName: "f", hasEOL: false });
const read = (...pieces) => joinLines(pieces, 800, () => false);

test("lines, powers and chemical formulas are kept", () => {
  const page = read(piece("About 3 × 10", 50, 700), piece("22", 110, 704, 7), piece(" atoms of H", 118, 700), piece("2", 173, 698, 7), piece("O", 177, 700), piece("The next line.", 50, 686));
  assert.deepEqual(page.lines.map((line) => line.text), ["About 3 × 10²² atoms of H₂O", "The next line."]);
  assert.equal(page.stacked, false);
});

test("a fraction is noticed, because its text alone would be wrong", () => {
  assert.equal(read(piece("The ratio is ", 50, 700), piece("1", 116, 706), piece("2", 116, 693), piece("of it", 125, 700)).stacked, true);
  assert.equal(read(piece("The ratio is ", 50, 700), piece("1", 116, 704, 7), piece("2", 116, 696, 7)).stacked, true);
});

test("an ordinary number ending and a second column are not fractions", () => {
  const page = read(piece("On the 4", 50, 700), piece("th", 90, 704, 7), piece(" day", 98, 700), piece("Left column ends.", 50, 100), piece("Right column starts.", 320, 703));
  assert.equal(page.stacked, false);
  assert.equal(page.lines[0].text, "On the 4th day");
});

test("rows of columns are noticed as a table", () => {
  const row = (y) => ["Carbon", "12", "14.8 g"].map((text, n) => piece(text, 50 + n * 120, y));
  assert.equal(read(...row(700), ...row(685), ...row(670)).table, true);
});
