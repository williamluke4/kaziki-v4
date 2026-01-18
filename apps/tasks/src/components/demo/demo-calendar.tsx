'use client'

import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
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
  parseISO
} from 'date-fns'
import { generateDemoEvents, demoEventTypes, type DemoEvent } from './demo-data'

interface EventWithType extends DemoEvent {
  eventType: { id: string; name: string; color: string }
}

export function DemoCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedEvent, setSelectedEvent] = useState<EventWithType | null>(null)
  const demoEvents = useMemo(() => generateDemoEvents(currentMonth), [currentMonth])

  // Generate calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 })
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  }, [currentMonth])

  // Group into weeks
  const weeks = useMemo(() => {
    const result: Date[][] = []
    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(calendarDays.slice(i, i + 7))
    }
    return result
  }, [calendarDays])

  const today = new Date()

  // Get events that start on a specific day
  const getEventsStartingOnDay = (day: Date): EventWithType[] => {
    return demoEvents
      .filter((event) => {
        const start = parseISO(event.startDate)
        return isSameDay(start, day)
      })
      .map((event) => ({
        ...event,
        eventType: demoEventTypes.find((et) => et.id === event.eventTypeId)!
      }))
  }

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = parseISO(startDate)
    const end = parseISO(endDate)
    if (isSameDay(start, end)) {
      return format(start, 'MMM d, yyyy')
    }
    return `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`
  }

  return (
    <div className="p-3 overflow-y-auto flex-1 relative">
      {/* Event Detail Popup */}
      {selectedEvent && (
        <div className="absolute inset-0 bg-black/20 z-10 flex items-center justify-center p-4">
          <div className="bg-card rounded-lg shadow-lg w-full max-w-[240px] overflow-hidden">
            <div
              className="px-3 py-2 flex items-center justify-between"
              style={{ backgroundColor: selectedEvent.eventType.color }}
            >
              <span className="text-white text-sm font-medium">{selectedEvent.eventType.name}</span>
              <button
                onClick={() => setSelectedEvent(null)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3">
              <h3 className="font-medium text-foreground text-sm">{selectedEvent.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">
                {formatDateRange(selectedEvent.startDate, selectedEvent.endDate)}
              </p>
              {selectedEvent.description && (
                <p className="text-xs text-muted-foreground mt-2">{selectedEvent.description}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header with month navigation */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ChevronLeft className="w-4 h-4 text-muted-foreground" />
        </button>
        <h2 className="text-sm font-semibold text-foreground">{format(currentMonth, 'MMMM yyyy')}</h2>
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
          <div key={i} className="text-center text-[10px] text-muted-foreground font-medium py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className={`grid grid-cols-7 ${weekIdx > 0 ? 'border-t border-gray-200' : ''}`}>
            {week.map((day, dayIdx) => {
              const isCurrentMonth = isSameMonth(day, currentMonth)
              const isToday = isSameDay(day, today)
              const dayEvents = getEventsStartingOnDay(day)

              return (
                <div
                  key={dayIdx}
                  className={`
                    min-h-[44px] p-0.5 text-xs relative
                    ${dayIdx > 0 ? 'border-l border-gray-200' : ''}
                    ${!isCurrentMonth ? 'bg-muted' : 'bg-card'}
                  `}
                >
                  {/* Day number */}
                  <div className="flex justify-end">
                    <span
                      className={`
                      w-4 h-4 flex items-center justify-center rounded-full text-[10px]
                      ${isToday ? 'bg-blue-500 dark:bg-blue-600 text-white font-semibold' : ''}
                      ${!isCurrentMonth && !isToday ? 'text-gray-300' : ''}
                    `}
                    >
                      {format(day, 'd')}
                    </span>
                  </div>

                  {/* Events starting on this day */}
                  <div className="mt-0.5 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => (
                      <button
                        key={event.id}
                        onClick={() => setSelectedEvent(event)}
                        className="w-full text-left text-[8px] truncate rounded px-0.5 py-0.5 leading-tight font-medium hover:opacity-80 transition-opacity"
                        style={{
                          backgroundColor: event.eventType.color,
                          color: '#fff',
                          textShadow: '0 1px 1px rgba(0,0,0,0.1)'
                        }}
                        title={event.title}
                      >
                        {event.title}
                      </button>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[8px] text-muted-foreground px-0.5">+{dayEvents.length - 2}</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-2">
        {demoEventTypes.map((et) => (
          <div key={et.id} className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: et.color }} />
            <span className="text-[10px] text-muted-foreground">{et.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
