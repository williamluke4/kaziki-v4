# Custom Data: FeatureImplementations

### timed_tasks

*   [2026-01-11 09:16:20]

```json
{
  "commit": "9523840",
  "date": "2026-01-11",
  "files_modified": [
    "prisma/schema.prisma",
    "src/lib/recurrence.ts",
    "src/app/api/tasks/route.ts",
    "src/app/api/instances/[id]/complete/route.ts",
    "src/app/(app)/tasks/page.tsx",
    "src/app/(app)/dashboard/dashboard-client.tsx"
  ],
  "key_functions": {
    "applyTimeToDate": "Applies HH:mm string to a Date",
    "hasScheduledTime": "Returns true if datetime is not midnight",
    "getTimeFromDate": "Extracts HH:mm from datetime",
    "calculateDueDatesForOccurrence": "Returns array of datetimes for all scheduled times"
  },
  "ui_components": {
    "time_checkbox": "Checkbox to enable scheduled times",
    "time_inputs": "Array of time inputs with add/remove",
    "time_badge": "Badge showing time on dashboard tasks"
  },
  "database_changes": {
    "Task.scheduledTimes": "String[] array of HH:mm times",
    "TaskInstance.dueDate": "Changed from Date to DateTime"
  }
}
```
