import { startOfWeek, endOfWeek, eachDayOfInterval, format, startOfMonth, endOfMonth, addDays } from 'date-fns'

export interface DayDistribution {
  date: string // ISO date string
  dayName: string // e.g., "Mon", "Tue"
  dayOfMonth: number
  totalTasks: number
  completedTasks: number
  pendingTasks: number
  isOverloaded: boolean
  tasks: TaskSummary[]
}

export interface TaskSummary {
  id: string
  instanceId: string
  name: string
  status: 'pending' | 'completed' | 'incomplete'
  scheduledTime?: string
  assignedTo: string
  departmentId?: string
  departmentName?: string
  routineId: string
  routineName: string
}

export interface WeeklyDistribution {
  weekStart: string
  weekEnd: string
  days: DayDistribution[]
  totalTasks: number
  averageTasksPerDay: number
  overloadThreshold: number
  overloadedDays: number
}

export interface MonthlyDistribution {
  month: string
  year: number
  weeks: DayDistribution[][]
  totalTasks: number
  averageTasksPerDay: number
  overloadThreshold: number
}

export interface RedistributionSuggestion {
  fromDate: string
  toDate: string
  taskId: string
  taskName: string
  reason: string
}

export interface FilterOptions {
  departmentId?: string
  routineId?: string
  dateRange: {
    start: Date
    end: Date
  }
}

// Calculate overload threshold based on average + standard deviation
export function calculateOverloadThreshold(dailyCounts: number[]): number {
  if (dailyCounts.length === 0) return 5 // Default threshold

  const average = dailyCounts.reduce((sum, count) => sum + count, 0) / dailyCounts.length

  // Calculate standard deviation
  const squaredDiffs = dailyCounts.map(count => Math.pow(count - average, 2))
  const avgSquaredDiff = squaredDiffs.reduce((sum, diff) => sum + diff, 0) / dailyCounts.length
  const stdDev = Math.sqrt(avgSquaredDiff)

  // Overload threshold = average + 1 standard deviation (minimum of 3)
  return Math.max(3, Math.ceil(average + stdDev))
}

// Generate weekly distribution data structure
export function generateWeekDays(weekStart: Date): { date: Date; dayName: string }[] {
  return eachDayOfInterval({
    start: startOfWeek(weekStart, { weekStartsOn: 1 }), // Monday start
    end: endOfWeek(weekStart, { weekStartsOn: 1 })
  }).map(date => ({
    date,
    dayName: format(date, 'EEE')
  }))
}

// Generate month calendar grid (6 weeks x 7 days)
export function generateMonthCalendar(year: number, month: number): Date[][] {
  const monthStart = startOfMonth(new Date(year, month))
  const monthEnd = endOfMonth(new Date(year, month))

  // Find the Monday before or on the first day
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 })

  const weeks: Date[][] = []
  let currentDate = calendarStart

  // Generate 6 weeks to cover any month layout
  for (let week = 0; week < 6; week++) {
    const weekDays: Date[] = []
    for (let day = 0; day < 7; day++) {
      weekDays.push(currentDate)
      currentDate = addDays(currentDate, 1)
    }
    weeks.push(weekDays)

    // Stop if we've passed the month end and completed a full week
    if (currentDate > monthEnd && week >= 3) {
      break
    }
  }

  return weeks
}

// Get color intensity for heatmap (0-4 scale)
export function getHeatmapIntensity(taskCount: number, maxCount: number): number {
  if (maxCount === 0 || taskCount === 0) return 0
  const ratio = taskCount / maxCount
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

// Get heatmap color based on intensity and overload status
export function getHeatmapColor(intensity: number, isOverloaded: boolean): string {
  if (isOverloaded) {
    return 'bg-red-500'
  }

  const colors = [
    'bg-gray-100', // 0 tasks
    'bg-blue-100', // low
    'bg-blue-200', // medium-low
    'bg-blue-300', // medium-high
    'bg-blue-400', // high
  ]

  return colors[intensity] || colors[0]
}

// Generate redistribution suggestions for overloaded days
export function generateRedistributionSuggestions(
  distribution: WeeklyDistribution,
  maxSuggestions: number = 3
): RedistributionSuggestion[] {
  const suggestions: RedistributionSuggestion[] = []

  // Sort days by task count
  const sortedDays = [...distribution.days].sort((a, b) => b.totalTasks - a.totalTasks)

  // Find overloaded days and underloaded days
  const overloadedDays = sortedDays.filter(d => d.isOverloaded)
  const underloadedDays = sortedDays
    .filter(d => !d.isOverloaded && d.totalTasks < distribution.averageTasksPerDay)
    .reverse() // Least busy first

  for (const overloadedDay of overloadedDays) {
    if (suggestions.length >= maxSuggestions) break

    // Find tasks that could be moved (pending, not time-sensitive)
    const movableTasks = overloadedDay.tasks.filter(t =>
      t.status === 'pending' && !t.scheduledTime
    )

    for (const task of movableTasks) {
      if (suggestions.length >= maxSuggestions) break

      // Find best target day
      const targetDay = underloadedDays.find(d =>
        d.date !== overloadedDay.date
      )

      if (targetDay) {
        suggestions.push({
          fromDate: overloadedDay.date,
          toDate: targetDay.date,
          taskId: task.id,
          taskName: task.name,
          reason: `Move from ${overloadedDay.dayName} (${overloadedDay.totalTasks} tasks) to ${targetDay.dayName} (${targetDay.totalTasks} tasks) to balance workload`
        })
      }
    }
  }

  return suggestions
}

// Format date for display
export function formatDisplayDate(dateStr: string): string {
  return format(new Date(dateStr), 'EEEE, MMMM d')
}

// Check if a date is today
export function isToday(dateStr: string): boolean {
  return format(new Date(), 'yyyy-MM-dd') === dateStr
}

// Check if a date is in the current month
export function isCurrentMonth(date: Date, currentMonth: number): boolean {
  return date.getMonth() === currentMonth
}
