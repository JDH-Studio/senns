/**
 * Puts the page reader and the text recogniser into public/reader, so admins' browsers load them from Senns itself
 * and nothing is sent to an outside service. Runs before every build and dev start.
 */
import { copyFileSync, cpSync, mkdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public/reader");
const require = createRequire(import.meta.url);
const folder = (name) => path.dirname(realpathSync(require.resolve(`${name}/package.json`)));
const pdf = folder("pdfjs-dist");
const ocr = folder("tesseract.js");
const core = path.dirname(createRequire(path.join(ocr, "package.json")).resolve("tesseract.js-core/package.json"));
const words = folder("@tesseract.js-data/eng");

mkdirSync(target, { recursive: true });
copyFileSync(path.join(pdf, "build/pdf.worker.min.mjs"), path.join(target, "pdf.worker.min.mjs"));
for (const name of ["wasm", "standard_fonts", "cmaps"]) cpSync(path.join(pdf, name), path.join(target, name), { recursive: true });
copyFileSync(path.join(ocr, "dist/worker.min.js"), path.join(target, "ocr-worker.min.js"));
for (const kind of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) copyFileSync(path.join(core, `tesseract-core-${kind}.wasm.js`), path.join(target, `tesseract-core-${kind}.wasm.js`));
copyFileSync(path.join(words, "4.0.0_best_int/eng.traineddata.gz"), path.join(target, "eng.traineddata.gz"));
