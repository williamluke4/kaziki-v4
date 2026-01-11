import { addDays, addWeeks, addMonths, setDate, getDay, startOfDay, isAfter, isSameDay, setHours, setMinutes, format } from 'date-fns'
import { RecurrenceConfig } from './types'

/**
 * Calculate the first due date for a new task based on its recurrence pattern.
 * For most patterns, this is today or the next occurrence in the pattern.
 */
export function calculateFirstDueDate(recurrence: RecurrenceConfig): Date | null {
  const today = startOfDay(new Date())

  switch (recurrence.type) {
    case 'once':
      // One-time task is due today
      return today

    case 'daily':
      // Daily task starts today
      return today

    case 'weekly':
      // Find the next matching day of week (including today)
      return findNextMatchingDayOfWeek(today, recurrence.daysOfWeek || [], true)

    case 'monthly':
      // Find the next occurrence of this day of month (including today)
      return findNextDayOfMonth(today, recurrence.dayOfMonth || 1, true)

    case 'custom':
      // Custom interval starts today
      return today

    default:
      return today
  }
}

/**
 * Calculate the next due date based on recurrence config and previous due date.
 * For calendar-anchored patterns (daily, weekly, monthly), finds next occurrence after previous due date.
 * For interval-based patterns (custom), adds the interval to previous due date.
 */
export function calculateNextDueDate(
  recurrence: RecurrenceConfig,
  previousDueDate: Date
): Date | null {
  const prevDate = startOfDay(previousDueDate)

  switch (recurrence.type) {
    case 'once':
      // One-time task - no next instance
      return null

    case 'daily':
      // Next day after previous due date
      return addDays(prevDate, 1)

    case 'weekly':
      // Find next matching day of week AFTER previous due date
      return findNextMatchingDayOfWeek(prevDate, recurrence.daysOfWeek || [], false)

    case 'monthly':
      // Find next occurrence of this day of month AFTER previous due date
      return findNextDayOfMonth(prevDate, recurrence.dayOfMonth || 1, false)

    case 'custom':
      // Add interval to previous due date
      const interval = recurrence.interval || 1
      const unit = recurrence.unit || 'days'
      if (unit === 'weeks') {
        return addWeeks(prevDate, interval)
      } else {
        return addDays(prevDate, interval)
      }

    default:
      return null
  }
}

/**
 * Find the next day that matches one of the specified days of week.
 * @param fromDate - Start searching from this date
 * @param daysOfWeek - Array of day numbers [0=Sun, 1=Mon, ... 6=Sat]
 * @param includeFromDate - If true, fromDate itself can be returned if it matches
 */
function findNextMatchingDayOfWeek(
  fromDate: Date,
  daysOfWeek: number[],
  includeFromDate: boolean
): Date | null {
  if (daysOfWeek.length === 0) {
    return null
  }

  const sortedDays = [...daysOfWeek].sort((a, b) => a - b)
  let checkDate = includeFromDate ? fromDate : addDays(fromDate, 1)

  // Check up to 7 days to find a match
  for (let i = 0; i < 7; i++) {
    const dayOfWeek = getDay(checkDate)
    if (sortedDays.includes(dayOfWeek)) {
      return checkDate
    }
    checkDate = addDays(checkDate, 1)
  }

  // Shouldn't reach here if daysOfWeek is valid
  return null
}

/**
 * Find the next occurrence of a specific day of month.
 * Handles month-end edge cases (e.g., 31st in February becomes 28th/29th).
 * @param fromDate - Start searching from this date
 * @param dayOfMonth - Day of month (1-31)
 * @param includeFromDate - If true, fromDate itself can be returned if it matches
 */
function findNextDayOfMonth(
  fromDate: Date,
  dayOfMonth: number,
  includeFromDate: boolean
): Date {
  const clampedDay = Math.min(Math.max(dayOfMonth, 1), 31)

  // Try current month
  const targetDate = setDateSafe(fromDate, clampedDay)

  if (includeFromDate && isSameDay(targetDate, fromDate)) {
    return targetDate
  }

  if (isAfter(targetDate, fromDate)) {
    return targetDate
  }

  // Move to next month
  const nextMonth = addMonths(fromDate, 1)
  return setDateSafe(nextMonth, clampedDay)
}

/**
 * Safely set the day of month, handling month-end edge cases.
 * If the day doesn't exist in the month (e.g., 31st in April), uses the last day of the month.
 */
function setDateSafe(date: Date, dayOfMonth: number): Date {
  const result = setDate(date, 1) // Start at 1st to avoid overflow
  const lastDayOfMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()
  const safeDay = Math.min(dayOfMonth, lastDayOfMonth)
  return setDate(result, safeDay)
}

/**
 * Generate a human-readable label for a recurrence configuration.
 */
export function getRecurrenceLabel(recurrence: RecurrenceConfig): string {
  switch (recurrence.type) {
    case 'once':
      return 'One-time'

    case 'daily':
      return 'Daily'

    case 'weekly':
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      const days = (recurrence.daysOfWeek || [])
        .sort((a, b) => a - b)
        .map(d => dayNames[d])
        .join(', ')
      return days ? `Weekly: ${days}` : 'Weekly'

    case 'monthly':
      const day = recurrence.dayOfMonth || 1
      return `Monthly on ${ordinal(day)}`

    case 'custom':
      const interval = recurrence.interval || 1
      const unit = recurrence.unit || 'days'
      const unitLabel = interval === 1 ? unit.slice(0, -1) : unit
      return `Every ${interval} ${unitLabel}`

    default:
      return 'Unknown'
  }
}

/**
 * Convert a number to its ordinal form (1st, 2nd, 3rd, etc.)
 */
function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

/**
 * Apply a time string (HH:mm) to a date.
 * Returns a new date with the specified time.
 */
export function applyTimeToDate(date: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number)
  let result = setHours(date, hours)
  result = setMinutes(result, minutes)
  return result
}

/**
 * Check if a date has a scheduled time (not midnight).
 * Returns false if time is 00:00, true otherwise.
 */
export function hasScheduledTime(date: Date): boolean {
  return date.getHours() !== 0 || date.getMinutes() !== 0
}

/**
 * Get time string (HH:mm) from a datetime.
 */
export function getTimeFromDate(date: Date): string {
  return format(date, 'HH:mm')
}

/**
 * Calculate all due datetimes for a single occurrence.
 * If scheduledTimes is empty, returns the base date at midnight (all-day).
 * If scheduledTimes has values, returns one datetime per time.
 */
export function calculateDueDatesForOccurrence(
  baseDate: Date,
  scheduledTimes: string[]
): Date[] {
  if (!scheduledTimes || scheduledTimes.length === 0) {
    // All-day task: single instance at midnight
    return [startOfDay(baseDate)]
  }

  // Timed task: one instance per scheduled time
  return scheduledTimes.map(time => applyTimeToDate(startOfDay(baseDate), time))
}
