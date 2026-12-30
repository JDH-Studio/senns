# Senns content handover (for Codex)

Codex owns content generation for Senns: new course lessons, exam questions, lesson videos, top-ups and explanation batches. The model never accesses the database.

## Never
- Never use Cubbes material, invent a course outline, or claim a lecturer checked anything.
- Never put personal data, keys or tokens in this public repository.
- Never delete content or touch users, enrolments, notifications or email.

## Schedule
Work down schedule.csv one course at a time: top up question sets below 60 MCQs to 61 MCQs and 6 written questions; then create lessons for courses with no lessons; finally add second papers when those queues are complete. Preserve all existing top-up questions and IDs. Skip AUE courses and AUE-GST 100/131. Skip a course with a clear reason if no NUC CCMAS outline matches its code and title.

States are `todo`, `ready`, `published`, and `skipped: reason`. A course left incomplete only because of a check failure returns to `todo` for retry.

## Course standard
- Use the matching official NUC CCMAS outline. Save its text and URL in outline.txt.
- New courses have 5 modules, 15–18 lessons, one checkpoint and five flashcards per lesson. Teaching text is 270–320 words per lesson. Use plain English, original writing and Nigerian examples.
- Follow the schema and keys in the sample files. Every lesson has a valid example block. Every formula in strings is inside `\( \)` as LaTeX; naira inside maths is `\text{N}`.
- Papers have 61 MCQs and 6 written questions. Use four distinct options, spread correct positions over A–D, and provide a reason for every option.
- Every reason and solution is a full sentence of 8–25 words explaining why. It must not equal or merely restate its option or question. For calculation distractors, name the real arithmetic slip.
- Do not write “textbook”, “notes”, “chapter” or “the passage” in questions, options or reasons.
- videos.json has one real, relevant English YouTube video per lesson title. Verify each through YouTube oEmbed. Never invent an ID.

## Gates and publishing
Before publishing, run validate.mts (output starts with `0 problems`) and check-course.mjs. The check reruns options and solution wording gates. A blind-solve result file must have zero mismatches and the SHA-256 of the exact exam file being published. Video entries must have passed oEmbed. Explanation batches must pass check-explanations.mjs.

The fixed scripts/content/publish.mjs publishes every checked schedule row marked `ready` and every unapplied checked explanation batch. The runner calls it after each successful unit; it can also run alone to publish pending work. The model itself still never touches the database. The publisher uses only `supabase db query --linked` and fixed SQL, with no model-written SQL. New-course SQL must match the fixed release template and is dry-run first with a forced exception inside its transaction; it proceeds only when the course has no lessons in the target modules and no matching exam set. Top-ups read the live paper and revision, save a document backup, append additions while preserving every existing question and ID, and use admin_mutate_past_paper_v1 with a revision guard. Explanation batches apply in one transaction, save old-row backups and keep undo SQL. Each path verifies published counts and checks that notification_recipients count is unchanged. No notification or email is queued.

After each unit passes, the runner calls the publisher. It verifies published counts, sets schedule.csv to `published`, appends to LOG.md, then commits and pushes to main. Synchronize with remote main first and never force push. A publish failure stops the runner; two consecutive failures stop all work. Check failures are sent back to Codex with the full failure list for up to four fix rounds.

## Running unattended
run.mjs takes the next todo row, runs one fresh `codex exec` in a small work folder, checks the result, invokes the fixed publisher, commits and pushes directly to main, then continues. It stops on a usage limit or repeated failures and can resume from the work folder. Use the best model allowed by the existing ChatGPT sign-in without wasting usage; gpt-6-luna needed high effort to pass.

## Explanation batches
Work published bank questions first, then checkpoints and past questions as scheduled. Base explanations on published lessons. If a keyed answer is doubtful, mark it skipped with a reason; never change the key. Question versions are immutable; only private.question_option_explanations rows are changed. The publisher checks each batch, saves a backup of old rows, keeps its undo SQL, dry-runs with a forced rollback, then applies one transaction. Saved attempt reviews resolve current correction data at display time.
