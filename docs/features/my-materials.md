# My materials

A student adds a PDF, a Word file or photos of their own notes and gets a short lesson, a quiz and answers from those notes.

- **Reading:** the browser reads the file (`lib/my-materials-read.ts`). The server receives only words, and small pictures of pages without usable words. Pictures are passed to the AI once and never saved.
- **AI:** `lib/my-materials-ai.ts` holds the requests and checks every reply. Text in the notes is treated as data. Links and HTML are removed, and page numbers must exist.
- **Ask:** `start_my_material_question_v1` sends short notes whole, and otherwise the eight parts that best match the question (Postgres text search). The passages shown to the student come from the database, never from the AI.
- **Limits:** all in `private.my_material_limits()`. One upload and 10 questions a day for each student, 100 uploads and 250 questions for everyone, 8 saved sets, 80 MB in total. A day starts at midnight in California, when Google's free allowance starts again.
- **Cost:** `GEMINI_API_KEY` must belong to a Google project with no billing account, so Google refuses requests instead of charging. The code cannot check this. Do not rotate keys: Google's terms forbid getting round its limits.
- **Privacy:** only the owner can reach their notes; there is no admin access. Nothing about the student is sent to the AI. The warning on the Add notes screen and section 5 of the privacy policy must stay true.
- **Release:** run `20261229000100_my_materials.sql` before the site is published.

Tests: `node scripts/test-my-materials-database.mjs` and `node --test apps/web/lib/my-materials.test.mjs`.

## Nothing that isn't in the notes

The AI may only restate the notes. `lib/my-materials-ai.ts` asks for that and then checks it: `onlyFromNotes` removes every sentence with a number that isn't in the notes, too many words that aren't in them, or a remark such as "it is important to note". A quiz question is dropped if the question or its right answer fails the same check. The three wrong answers are the only text the AI makes up. A picture page is checked against the words the AI read from it. The check compares words, not meaning, so a sentence that uses the student's own words wrongly can still pass.
