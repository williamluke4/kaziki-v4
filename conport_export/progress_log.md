# Progress Log

## Completed Tasks
*   [2026-01-12 09:10:50] Homepage marketing copy changes - updated feature cards, removed routines section, deployed to production
*   [2026-01-11 09:16:03] Implemented timed tasks feature - tasks can now have optional scheduled times with multiple time slots per day
*   [2026-01-11 09:16:03] Updated Prisma schema: added scheduledTimes String[] to Task, changed TaskInstance.dueDate from Date to DateTime
*   [2026-01-11 09:16:03] Created time helper functions in recurrence.ts: applyTimeToDate, hasScheduledTime, getTimeFromDate, calculateDueDatesForOccurrence
*   [2026-01-11 09:16:03] Updated task creation API to accept scheduledTimes and generate multiple instances per time slot
*   [2026-01-11 09:16:03] Updated instance completion API to preserve time when generating next instance
*   [2026-01-11 09:16:03] Added time selection UI to tasks page with checkbox, time inputs, add/remove buttons
*   [2026-01-11 09:16:03] Added time badges to dashboard for timed tasks, tasks sorted by datetime
*   [2026-01-11 09:16:03] Deployed timed tasks feature to production at kaziki.app
