import assert from "node:assert/strict";
import { test } from "node:test";
import { documentTitle } from "./plan.ts";
import { calmCapitals, soundsLikeTitle, titleFromFileName } from "./titles.ts";

test("file names become names a student should see", () => {
  const names = {
    "03 Atomic_structure.pdf": "Atomic structure", "CHM101_03-ATOMIC_STRUCTURE_final_v2 (1).pdf": "Atomic structure", "CHM 101 Chemical Bonding.pdf": "Chemical Bonding",
    "introduction-to-statistics.pdf": "Introduction to statistics", "organicChemistry.pdf": "Organic Chemistry",
    "Chapter 4 - Cell Division.pdf": "Cell Division", "World War 2.pdf": "World War 2", "DNA AND RNA.pdf": "DNA and RNA", "Moles - Copy (2).pdf": "Moles", "Thermodynamics edited new.pdf": "Thermodynamics",
    "Virology.compressed.pdf": "Virology",
  };
  for (const [name, title] of Object.entries(names)) assert.equal(titleFromFileName(name), title, name);
});

test("a name that says nothing is left empty", () => {
  for (const name of ["scan001.pdf", "IMG_20260101_120000.jpg", "CHM 101.pdf", "doc1 final v2.docx", "WhatsApp Image 2026-12-01 at 10.22.pdf", "8f3a2c11.pdf", "New Document (3).pdf", "2026.pdf", "CamScanner 12-01-2026.pdf"]) assert.equal(titleFromFileName(name), "", name);
});

test("capitals calm down but short forms stay", () => {
  assert.equal(calmCapitals("DNA REPLICATION PART II"), "DNA replication part II");
  assert.equal(soundsLikeTitle("DNA"), true);
});

test("the document's own title is the largest useful heading", () => {
  const line = (text, size, top) => ({ text, size, top, gap: 1 });
  const body = Array.from({ length: 20 }, (_, n) => line("Ordinary words that fill the page in a normal size.", 10, 0.3 + n * 0.02));
  const page = (...heads) => [{ number: 1, picture: false, figures: [], lines: [...heads, ...body] }];
  assert.equal(documentTitle(page(line("UNIVERSITY OF LAGOS", 24, 0.1), line("CELL DIVISION", 18, 0.15), line("Mitosis", 14, 0.2))), "Cell division");
  assert.equal(documentTitle(page()), null);
});
