Maths in the live lessons and exam questions written as proper formulas: `\( \)` for formulas, backticks for code.

Each file is the exact SQL that ran once on 29 December 2026 with `supabase db query --linked -f <file>`. It adds new versions of the lessons and the exam question set; the older versions stay stored. Wording, answers and question numbers are unchanged apart from small typing fixes, three clearer reasons in GET 211 (questions 41, 43 and 60) and one reworded GET 211 flashcard front. Each file is all or nothing, stops if the live text is not what it expects, and queues no notification, so it cannot be run a second time.

The first run left out 19 older lessons in CHM 101, MTH 102, PHY 101, PHY 102 and PHY 107, because their check questions had no reason for each option and the site does not publish such lessons. `older-lessons/` holds the exact files that then updated those 19: the same formula changes, plus a written reason for every option. Answers are unchanged.
