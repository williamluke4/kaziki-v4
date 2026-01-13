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
  isWithinInterval,
  parseISO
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

  // Get events for a specific day
  const getEventsForDay = (day: Date): CalendarEvent[] => {
    return events.filter(event => {
      const start = parseISO(event.startDate)
      const end = parseISO(event.endDate)

      // Set time to start/end of day for comparison
      const dayStart = new Date(day)
      dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(day)
      dayEnd.setHours(23, 59, 59, 999)

      // Check if day falls within event range
      return isWithinInterval(dayStart, { start, end }) ||
             isWithinInterval(dayEnd, { start, end }) ||
             (dayStart <= start && dayEnd >= end)
    })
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
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="grid grid-cols-7 divide-x divide-slate-200">
            {week.map((day, dayIdx) => {
              const dayEvents = getEventsForDay(day)
              const isCurrentMonth = isSameMonth(day, currentMonth)
              const isToday = isSameDay(day, today)

              return (
                <div
                  key={dayIdx}
                  className={`min-h-[100px] p-1 cursor-pointer transition-colors hover:bg-slate-50 ${
                    !isCurrentMonth ? 'bg-slate-50/50' : ''
                  }`}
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

                  {/* Events */}
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map(event => (
                      <div
                        key={event.id}
                        className="text-xs truncate rounded px-1.5 py-0.5 cursor-pointer hover:opacity-80"
                        style={{
                          backgroundColor: event.eventType.color + '20',
                          color: event.eventType.color,
                          borderLeft: `3px solid ${event.eventType.color}`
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
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-slate-500 pl-1">
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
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
