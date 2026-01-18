'use client'

import { useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import { DayDistribution, getHeatmapIntensity } from '@/lib/task-distribution'

interface MonthlyCalendarHeatmapProps {
  weeks: DayDistribution[][]
  month: string
  year: number
  onDayClick: (day: DayDistribution) => void
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function MonthlyCalendarHeatmap({
  weeks,
  month,
  year,
  onDayClick
}: MonthlyCalendarHeatmapProps) {
  // Calculate max task count for intensity scaling
  const maxTaskCount = useMemo(() => {
    let max = 0
    weeks.forEach(week => {
      week.forEach(day => {
        if (day.totalTasks > max) max = day.totalTasks
      })
    })
    return max
  }, [weeks])

  // Get current month for highlighting
  const currentMonthIndex = new Date(`${month} 1, ${year}`).getMonth()

  // Check if a date is today
  const isToday = (dateStr: string) => {
    return format(new Date(), 'yyyy-MM-dd') === dateStr
  }

  // Check if date is in current month
  const isInCurrentMonth = (dateStr: string) => {
    return parseISO(dateStr).getMonth() === currentMonthIndex
  }

  // Get color based on task count and overload status
  const getCellColor = (day: DayDistribution, inCurrentMonth: boolean) => {
    if (!inCurrentMonth) {
      return 'bg-muted/50 text-muted-foreground'
    }

    if (day.isOverloaded) {
      return 'bg-red-500 dark:bg-red-600 text-white'
    }

    const intensity = getHeatmapIntensity(day.totalTasks, maxTaskCount)

    const colors = [
      'bg-card text-foreground',                    // 0 tasks
      'bg-blue-500/20 dark:bg-blue-600/20 text-foreground',             // low
      'bg-blue-500/40 dark:bg-blue-600/40 text-foreground',             // medium-low
      'bg-blue-500/60 dark:bg-blue-600/60 text-foreground',             // medium-high
      'bg-blue-500 dark:bg-blue-600 text-white',                        // high
    ]

    return colors[intensity] || colors[0]
  }

  return (
    <div className="w-full">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAY_LABELS.map(label => (
          <div
            key={label}
            className="text-center text-xs font-medium text-muted-foreground py-1"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="space-y-1">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7 gap-1">
            {week.map((day, dayIndex) => {
              const inCurrentMonth = isInCurrentMonth(day.date)
              const today = isToday(day.date)

              return (
                <button
                  key={day.date}
                  onClick={() => inCurrentMonth && onDayClick(day)}
                  disabled={!inCurrentMonth}
                  className={cn(
                    'aspect-square rounded-md p-1 flex flex-col items-center justify-center transition-all',
                    'text-sm font-medium min-h-[48px] sm:min-h-[56px]',
                    getCellColor(day, inCurrentMonth),
                    inCurrentMonth && 'hover:ring-2 hover:ring-blue-400 hover:ring-offset-1 cursor-pointer',
                    today && 'ring-2 ring-blue-600',
                    !inCurrentMonth && 'cursor-default'
                  )}
                  title={inCurrentMonth ? `${day.totalTasks} tasks on ${format(parseISO(day.date), 'MMM d')}` : ''}
                >
                  <span className="text-xs sm:text-sm">{day.dayOfMonth}</span>
                  {inCurrentMonth && day.totalTasks > 0 && (
                    <span className="text-[10px] sm:text-xs opacity-80">
                      {day.totalTasks}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-card border"></div>
          <span>0 tasks</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-blue-500/40 dark:bg-blue-600/40"></div>
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-blue-500 dark:bg-blue-600"></div>
          <span>High</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-red-500 dark:bg-red-600"></div>
          <span>Overloaded</span>
        </div>
      </div>
    </div>
  )
}
