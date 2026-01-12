# Decision Log

---
## Decision
*   [2026-01-12 11:37:19] Simplified admin login - email + PIN only, with org picker for multi-org admins

## Rationale
*   Reduces friction for returning admins who don't need to remember/type their org name. Multi-org admins (same email in multiple organizations) see an org picker after PIN verification.

## Implementation Details
*   Admin login API now: 1) Finds all admins with email, 2) Verifies PIN against each, 3) Returns org picker if multiple matches, 4) Completes login when org selected. Login page updated to remove org name field and add org-select step.

---
## Decision
*   [2026-01-12 11:37:19] Real-time organization name availability check during signup

## Rationale
*   Prevents users from going through the entire signup flow only to find out their org name is taken at the end. Immediate feedback improves UX.

## Implementation Details
*   New API endpoint /api/organisations/check-name performs case-insensitive check. Signup page debounces input (500ms) and shows spinner, green check (available), or red X (taken) next to org name field. Form blocks progression if name is taken.

---
## Decision
*   [2026-01-12 09:10:50] Homepage marketing copy revision - simplified messaging focused on core benefits

## Rationale
*   The original copy was too feature-focused and generic. The new copy emphasizes specific benefits for the target audience (hospitality teams, facilities managers) and simplifies the feature cards to focus on three core value props: recurring tasks, routines, and frictionless login.

## Implementation Details
*   Changes: 1) New headline: "Stop chasing staff. Start running operations." 2) Feature cards simplified to: "Set it and forget it", "Group tasks into routines", "Zero friction login" 3) Routines section deleted (concept moved to feature card) 4) Browser tab title fixed to "Kaziki — Task management for teams"

---
## Decision
*   [2026-01-11 09:15:40] Change TaskInstance.dueDate from Date to DateTime to support timed tasks

## Rationale
*   Need to store both date and time for timed task instances. The unique constraint @@unique([taskId, dueDate]) still works because full datetime values differ even for same-day tasks at different times.

## Implementation Details
*   Removed @db.Date annotation from dueDate field. Existing date-only values become midnight timestamps, which we treat as 'all-day' tasks.

---
## Decision
*   [2026-01-11 09:15:40] Treat midnight (00:00) timestamps as 'all-day' tasks

## Rationale
*   Need a way to distinguish timed tasks from all-day tasks without adding another field. Midnight is the natural default for date-only values and users rarely schedule tasks for exactly midnight.

## Implementation Details
*   hasScheduledTime() function returns false for midnight times, UI only shows time badge when hasScheduledTime returns true

---
## Decision
*   [2026-01-11 09:15:40] Each timed instance regenerates independently at the same time

## Rationale
*   When a task has multiple time slots (e.g., 9am and 2pm), completing the 9am instance should only create the next 9am instance. The 2pm slot is tracked separately.

## Implementation Details
*   Instance completion extracts time from completed instance using getTimeFromDate() and applies it to the next base date using applyTimeToDate()

---
## Decision
*   [2026-01-11 09:15:40] Calendar-anchored scheduling for recurring tasks

## Rationale
*   Completion timing should not shift the schedule. A Thursday task stays Thursday regardless of when it's completed. This matches user expectations for routine operational tasks.

## Implementation Details
*   calculateNextDueDate uses previous due date (not completion date) to find next occurrence in the pattern

---
## Decision
*   [2026-01-11 09:15:26] Store scheduled times as String[] on Task model rather than separate TimeSlot table

## Rationale
*   Simpler data model, times are just presentation hints not complex entities. Array of HH:mm strings is easy to work with and doesn't require joins.

## Implementation Details
*   Added scheduledTimes String[] @default([]) to Task model in Prisma schema
