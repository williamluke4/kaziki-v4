# System Patterns

---
## JSON Config Fields for Flexible Schemas
*   [2026-01-11 09:15:55]
Complex configuration like recurrence patterns and user permissions are stored as JSON fields rather than normalized tables. This allows schema flexibility without migrations for every new option. RecurrenceConfig and Permissions types provide TypeScript safety.

---
## Just-in-Time Instance Generation
*   [2026-01-11 09:15:55]
Task instances are generated one at a time rather than bulk-generating future instances. When a task is created, only the first instance is created. When that instance is completed, the next instance is generated. This keeps the database lean and allows schedule changes to take effect immediately.

---
## PIN-based Authentication for Shared Devices
*   [2026-01-11 09:15:55]
Users authenticate with a 4-digit PIN rather than passwords. JWT tokens are stored in httpOnly cookies. The device remembers recent users for quick re-login. This pattern works well for kiosk/tablet environments where multiple staff share a device.

---
## Recurrence Utility Module
*   [2026-01-11 09:15:55]
All recurrence logic is centralized in src/lib/recurrence.ts. Functions include calculateFirstDueDate(), calculateNextDueDate(), calculateDueDatesForOccurrence(), and various time helpers. This keeps scheduling logic out of API routes and makes it testable.

---
## Route Parameter Promises in Next.js 14
*   [2026-01-11 09:15:55]
Dynamic route parameters in Next.js 14 App Router are provided as Promises that must be awaited: const { id } = await params. This is different from the Pages Router pattern.
