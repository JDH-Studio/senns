# More exam questions for seven courses, 29 December 2026

These files were run on the live database, once each, in number order. Do not run them again: each one stops by itself if the live set is not exactly as it expects.

| Course | Before | Now |
|---|---|---|
| AUE-GST 221 | 40 | 67 |
| CYB 203 | 34 | 67 |
| GST 212 | 14 | 45 |
| COS 202 | 14 | 48 |
| AUE-CSC 204 | 14 | 48 |
| IFT 212 | 25 | 57 |
| AUE-CSC 403 | 9 | 45 |

- Questions were added. The existing questions and answers stayed as they were.
- `04-gst221.fix.sql` only changes the hyphen character in French number words, because the app was drawing "dix-huit" as a subtraction.
- The earlier version of each set stays stored in `private.past_paper_versions`.
- No notifications were sent.
- `09-gst221-lessons-hyphen.sql` fixes the same hyphen in three lines of two AUE-GST 221 lessons and adds a reason for every option in their check questions. Older lesson versions stay stored.
