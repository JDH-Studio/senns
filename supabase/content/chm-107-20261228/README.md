# CHM 107 lessons and exam questions

Written by Senns from the NUC CCMAS outline for CHM 107. These are not past papers.

`release.sql` adds everything in one transaction with `supabase db query --linked -f release.sql`. It is run directly, not as a migration. It stops if the course already has lessons, and it marks the lessons as announced so that no notification is queued.
