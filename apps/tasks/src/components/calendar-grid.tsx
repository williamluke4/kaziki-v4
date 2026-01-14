'use client'

import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  format,
  addMonths,
  subMonths,
  parseISO,
  differenceInDays,
  isBefore,
  isAfter
} from 'date-fns'

interface EventType {
  id: string
  name: string
  color: string
}

interface CalendarEvent {
  id: string
  title: string
  description: string | null
  startDate: string
  endDate: string
  allDay: boolean
  eventType: EventType
  user: { id: string; name: string } | null
}

interface CalendarGridProps {
  events: CalendarEvent[]
  currentMonth: Date
  onMonthChange: (date: Date) => void
  onEventClick?: (event: CalendarEvent) => void
  onDayClick?: (date: Date) => void
}

interface EventPosition {
  event: CalendarEvent
  startCol: number
  span: number
  row: number
}

export function CalendarGrid({
  events,
  currentMonth,
  onMonthChange,
  onEventClick,
  onDayClick
}: CalendarGridProps) {
  // Generate all days for the calendar view
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    // Week starts on Monday (weekStartsOn: 1)
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 })
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

    return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  }, [currentMonth])

  // Group days into weeks
  const weeks = useMemo(() => {
    const result: Date[][] = []
    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(calendarDays.slice(i, i + 7))
    }
    return result
  }, [calendarDays])

  // Calculate event positions for a week (for spanning events)
  const getEventPositionsForWeek = (week: Date[]): EventPosition[] => {
    const weekStart = week[0]
    const weekEnd = week[6]
    const positions: EventPosition[] = []
    const rowTracker: boolean[][] = [] // Track which cells are occupied

    // Sort events by start date, then by duration (longer first)
    const weekEvents = events
      .filter(event => {
        const eventStart = parseISO(event.startDate)
        const eventEnd = parseISO(event.endDate)
        // Event overlaps with this week
        return !isAfter(eventStart, weekEnd) && !isBefore(eventEnd, weekStart)
      })
      .sort((a, b) => {
        const aStart = parseISO(a.startDate)
        const bStart = parseISO(b.startDate)
        const aDuration = differenceInDays(parseISO(a.endDate), aStart)
        const bDuration = differenceInDays(parseISO(b.endDate), bStart)
        // Sort by start date, then by duration (longer first)
        if (aStart.getTime() !== bStart.getTime()) {
          return aStart.getTime() - bStart.getTime()
        }
        return bDuration - aDuration
      })

    for (const event of weekEvents) {
      const eventStart = parseISO(event.startDate)
      const eventEnd = parseISO(event.endDate)

      // Calculate start column (0-6) within this week
      let startCol = 0
      if (isAfter(eventStart, weekStart)) {
        startCol = differenceInDays(eventStart, weekStart)
      }

      // Calculate span (how many days in this week)
      let endCol = 6
      if (isBefore(eventEnd, weekEnd)) {
        endCol = differenceInDays(eventEnd, weekStart)
      }
      const span = endCol - startCol + 1

      // Find a row that's free for this span
      let row = 0
      let foundRow = false
      while (!foundRow) {
        if (!rowTracker[row]) {
          rowTracker[row] = Array(7).fill(false)
        }
        // Check if all cells in this span are free
        let allFree = true
        for (let i = startCol; i <= endCol; i++) {
          if (rowTracker[row][i]) {
            allFree = false
            break
          }
        }
        if (allFree) {
          // Mark cells as occupied
          for (let i = startCol; i <= endCol; i++) {
            rowTracker[row][i] = true
          }
          foundRow = true
        } else {
          row++
        }
      }

      positions.push({ event, startCol, span, row })
    }

    return positions
  }

  const today = new Date()

  return (
    <div className="bg-white rounded-lg border border-slate-200">
      {/* Header with navigation */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onMonthChange(subMonths(currentMonth, 1))}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-lg font-semibold text-slate-900">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onMonthChange(addMonths(currentMonth, 1))}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Day headers - Mon to Sun */}
      <div className="grid grid-cols-7 border-b border-slate-200">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
          <div
            key={day}
            className="p-2 text-center text-sm font-medium text-slate-500 bg-slate-50"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="divide-y divide-slate-200">
        {weeks.map((week, weekIdx) => {
          const eventPositions = getEventPositionsForWeek(week)
          const maxRows = eventPositions.length > 0 ? Math.max(...eventPositions.map(p => p.row)) + 1 : 0

          return (
            <div key={weekIdx} className="relative">
              {/* Day cells */}
              <div className="grid grid-cols-7 divide-x divide-slate-200">
                {week.map((day, dayIdx) => {
                  const isCurrentMonth = isSameMonth(day, currentMonth)
                  const isToday = isSameDay(day, today)

                  return (
                    <div
                      key={dayIdx}
                      className={`min-h-[100px] p-1 cursor-pointer transition-colors hover:bg-slate-50 ${
                        !isCurrentMonth ? 'bg-slate-50/50' : ''
                      }`}
                      style={{ paddingBottom: `${Math.max(maxRows * 24 + 8, 8)}px` }}
                      onClick={() => onDayClick?.(day)}
                    >
                      {/* Day number */}
                      <div className="flex justify-end mb-1">
                        <span
                          className={`text-sm w-7 h-7 flex items-center justify-center rounded-full ${
                            isToday
                              ? 'bg-blue-500 text-white font-semibold'
                              : isCurrentMonth
                              ? 'text-slate-900'
                              : 'text-slate-400'
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Spanning event bars */}
              <div className="absolute left-0 right-0 top-[36px] pointer-events-none">
                {eventPositions.map(({ event, startCol, span, row }) => (
                  <div
                    key={`${event.id}-${weekIdx}`}
                    className="absolute text-xs truncate rounded px-1.5 py-0.5 cursor-pointer hover:opacity-80 pointer-events-auto"
                    style={{
                      left: `calc(${(startCol / 7) * 100}% + 4px)`,
                      width: `calc(${(span / 7) * 100}% - 8px)`,
                      top: `${row * 24}px`,
                      backgroundColor: event.eventType.color,
                      color: '#fff',
                      textShadow: '0 1px 2px rgba(0,0,0,0.2)'
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onEventClick?.(event)
                    }}
                    title={event.title}
                  >
                    {event.title}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Legend - show event types used this month */}
      {events.length > 0 && (
        <div className="p-3 border-t border-slate-200 bg-slate-50">
          <div className="flex flex-wrap gap-4">
            {Array.from(new Set(events.map(e => e.eventType.id))).map(typeId => {
              const eventType = events.find(e => e.eventType.id === typeId)?.eventType
              if (!eventType) return null
              return (
                <div key={typeId} className="flex items-center gap-1.5 text-sm">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: eventType.color }}
                  />
                  <span className="text-slate-600">{eventType.name}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
