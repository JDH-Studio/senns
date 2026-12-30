# Senns content handover (for Codex)

You own all content generation for Senns: new course lessons, exam questions and lesson videos, and more questions for small sets.
Do not ask another assistant to write or check content.

## Never
- Never run release.sql, `supabase db push` or anything else that changes the live database. Never publish, notify or email.
- No API keys, nothing paid. Use only the existing ChatGPT sign-in.
- Never use Cubbes material. Never invent a course outline. Never claim a lecturer checked anything.
- This repository is public: no personal data, keys or tokens in any file or commit.

## Schedule (schedule.csv in this folder: code, title, students, lessons, questions, state)
Work down it in this order, one course at a time, each finished completely before the next:
1. Question sets with fewer than 60 multiple choice questions, most students first: add new, non-duplicate questions up to 61 multiple choice and 6 written. Keep every existing question and id unchanged.
2. Courses with no lessons, most students first, then by code. Skip AUE- courses and AUE-GST 100/131.
3. When 1 and 2 are done, add a second paper of 61 + 6 "Exam questions" to the courses with the most students.
State values: todo, ready (checked and pushed, waiting to be published), skipped (give the reason), published.
Skip a course when no NUC CCMAS outline matches its code AND title (for example MTH 202, PPL 321).

## Course standard
- Outline: NUC CCMAS for that code (diaspora-bridge.education.gov.ng/bridge-p/ccmas-courses or the nuc.edu.ng CCMAS PDFs). Save the text and URL in outline.txt.
- 5 modules, 15 to 18 lessons, 270 to 320 words of teaching text each, one checkpoint and 5 flashcards. Plain English, own words, Nigerian examples.
- Files: lessons.json and exam-questions.json with exactly the keys of supabase/content/sen-301-20261228/; folder supabase/content/<code>-<yyyymmdd>/. logical_key and ids follow the same pattern. source_reference: "Written by Senns from the NUC CCMAS outline for <code>".
- Block types exactly as in packages/core/src/ingestion/schemas.ts. A worked_example has title, problem, steps of {calculation (LaTeX), explanation} and answer; a plain example is {"type":"callout","tone":"example","title","text"}. Every lesson has one of the two.
- 61 multiple choice and 6 written. 4 distinct options. Correct positions spread over A to D (shuffle by script). A real reason of at least 4 words for every option; for a calculation, name the slip that really gives that wrong number.
- Every formula in every string inside \( \) as LaTeX. Inside maths write naira as \text{N}. Code in backticks.
- Never write "textbook", "notes", "chapter" or "the passage" in questions, options or reasons. No filler or repeated text.
- videos.json and apps/web/components/lesson/curated-video-library.ts: one real YouTube video per lesson title, English, on topic, found by search and confirmed through YouTube oembed. Never invent an id.
- Remove anything doubtful.

## Checks (all must pass before a course is "ready")
1. Every block passes lessonBlockSchema and validateTeachingLessonBlocks; every \( \) span and calculation renders with KaTeX strict.
2. Counts, key spread, reasons of 4+ words, median lesson words, no duplicate prompts, videos exist.
3. Blind solve: a separate `codex exec` that sees only prompts and options answers every multiple choice question and recomputes every sum. Settle every mismatch; drop and replace a question you cannot settle.
4. curated-video-library.ts still type-checks.
Then: `python scripts/content/release.py <folder>` to build release.sql (do not run it), commit that folder, the video library and schedule.csv, `git pull --rebase`, push to main. Never force push. Add one line to scripts/content/LOG.md: course, counts, mismatches, result.
If a course still fails after two fix rounds, mark it skipped with the reason and move on.

## Running unattended
Write run.ps1 here: it takes the next todo row, runs one fresh `codex exec` for it (small context, model given with -m), runs the checks, commits, pushes and repeats. It stops cleanly on a usage limit or repeated errors, and can be started again to resume. Use the best model the ChatGPT sign-in allows that is not wasteful; gpt-6-luna needed high effort to pass.

## Job: fix explanations (next job after the current course, before any further new course)
Fix published bank questions that lack a real reason for every option, or whose explanation only repeats the answer.
- Order: ENT 211 first, then other courses by most repeats and most students (repeats before missing reasons), then lesson checkpoints, then published past questions.
- A real reason for every option, the right one included: 8 to 25 plain words, saying why it is right or wrong. Base it on the course's published lessons.
- If a keyed answer looks wrong or doubtful, set "skip" with the reason and list it. Never guess or change a key.
- Standard for all content, new courses too: no reason or solution text may equal or merely restate its option.
- Work from a read-only export kept outside this repository. Question versions are immutable: write only reason rows in private.question_option_explanations, the way supabase/migrations/20261225001000_answer_review.sql does. Confirm that reviews of already saved attempts will show the new reasons; report it if they will not.
- Check each batch: `node scripts/content/check-explanations.mjs <batch.json>` (format in the script). It must pass.
- Per batch, prepare one SQL file and one undo file outside this repository. Do not load either into the live database until John says publish.
