'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  CheckCircle,
  Plus,
  Trash2,
  ToggleLeft,
  UserPlus,
  Clock,
  CalendarDays
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

interface LogEntry {
  id: string
  action: string
  entityType: string
  entityId: string
  details: Record<string, unknown>
  createdAt: string
  user: { id: string; name: string }
}

interface CalendarEvent {
  id: string
  title: string
  startDate: string
  endDate: string
  eventType: { id: string; name: string; color: string }
  user: { id: string; name: string } | null
  createdAt: string
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  task_completed: <CheckCircle className="w-4 h-4 text-green-500" />,
  task_created: <Plus className="w-4 h-4 text-blue-500" />,
  task_deleted: <Trash2 className="w-4 h-4 text-red-500" />,
  routine_created: <Plus className="w-4 h-4 text-blue-500" />,
  routine_deleted: <Trash2 className="w-4 h-4 text-red-500" />,
  routine_toggled: <ToggleLeft className="w-4 h-4 text-amber-500" />,
  user_invited: <UserPlus className="w-4 h-4 text-purple-500" />,
  user_joined: <UserPlus className="w-4 h-4 text-green-500" />
}

const ACTION_LABELS: Record<string, string> = {
  task_completed: 'completed task',
  task_created: 'created task',
  task_deleted: 'deleted task',
  routine_created: 'created routine',
  routine_deleted: 'deleted routine',
  routine_toggled: 'toggled routine',
  user_invited: 'sent an invite',
  user_joined: 'joined the team'
}

export default function ActivityPage() {
  const [activeTab, setActiveTab] = useState('tasks')
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingEvents, setIsLoadingEvents] = useState(false)
  const [filter, setFilter] = useState('last7days')
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    fetchActivity()
  }, [filter])

  useEffect(() => {
    if (activeTab === 'calendar') {
      fetchCalendarEvents()
    }
  }, [activeTab, filter])

  const fetchActivity = async (cursor?: string) => {
    if (!cursor) {
      setIsLoading(true)
    } else {
      setIsLoadingMore(true)
    }

    try {
      const url = cursor
        ? `/api/activity?filter=${filter}&cursor=${cursor}`
        : `/api/activity?filter=${filter}`
      const response = await fetch(url)
      const data = await response.json()

      if (data.success) {
        if (cursor) {
          setEntries(prev => [...prev, ...data.data.entries])
        } else {
          setEntries(data.data.entries)
        }
        setNextCursor(data.data.nextCursor)
        setHasMore(data.data.hasMore)
      }
    } catch (err) {
      console.error('Failed to fetch activity:', err)
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }

  const loadMore = () => {
    if (nextCursor) {
      fetchActivity(nextCursor)
    }
  }

  const fetchCalendarEvents = async () => {
    setIsLoadingEvents(true)
    try {
      // Calculate date range based on filter
      const now = new Date()
      let start: Date
      if (filter === 'today') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      } else if (filter === 'last7days') {
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      } else {
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      }

      const response = await fetch(
        `/api/events?start=${start.toISOString()}&end=${now.toISOString()}`
      )
      const data = await response.json()

      if (data.success) {
        // Sort by start date descending (most recent first)
        const sorted = data.data.sort((a: CalendarEvent, b: CalendarEvent) =>
          new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
        )
        setCalendarEvents(sorted)
      }
    } catch (err) {
      console.error('Failed to fetch calendar events:', err)
    } finally {
      setIsLoadingEvents(false)
    }
  }

  const getActionDescription = (entry: LogEntry) => {
    const action = ACTION_LABELS[entry.action] || entry.action
    const entityName = (entry.details as { name?: string }).name || entry.entityType

    return (
      <span>
        <span className="font-medium">{entry.user.name}</span>
        {' '}{action}{' '}
        <span className="font-medium">{entityName}</span>
      </span>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold"><span className="text-gray-900">Recent</span><span className="text-blue-600">Activity</span></h1>
          <p className="text-slate-500">Recent activity in your organization</p>
        </div>

        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="last7days">Last 7 days</SelectItem>
            <SelectItem value="last30days">Last 30 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="calendar">Calendar Events</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="mt-4">
          {isLoading && (
            <div className="text-center py-12 text-slate-500">
              Loading activity...
            </div>
          )}

          {!isLoading && entries.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-slate-500">
                  No activity recorded yet. Activity will appear here as your team uses Kaziki.
                </p>
              </CardContent>
            </Card>
          )}

          {entries.length > 0 && (
            <div className="space-y-2">
              {entries.map((entry) => (
                <Card key={entry.id}>
                  <CardContent className="py-3 flex items-center gap-3">
                    <div className="flex-shrink-0">
                      {ACTION_ICONS[entry.action] || <Clock className="w-4 h-4 text-slate-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700">
                        {getActionDescription(entry)}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {hasMore && (
                <div className="text-center pt-4">
                  <Button
                    variant="outline"
                    onClick={loadMore}
                    disabled={isLoadingMore}
                  >
                    {isLoadingMore ? 'Loading...' : 'Load more'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="calendar" className="mt-4">
          {isLoadingEvents && (
            <div className="text-center py-12 text-slate-500">
              Loading calendar events...
            </div>
          )}

          {!isLoadingEvents && calendarEvents.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-slate-500">
                  No calendar events in this time period.
                </p>
              </CardContent>
            </Card>
          )}

          {calendarEvents.length > 0 && (
            <div className="space-y-2">
              {calendarEvents.map((event) => (
                <Card key={event.id}>
                  <CardContent className="py-3 flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: event.eventType.color }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700 font-medium">
                        {event.title}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <CalendarDays className="w-3 h-3" />
                        <span>
                          {format(new Date(event.startDate), 'MMM d')}
                          {event.startDate !== event.endDate && (
                            <> - {format(new Date(event.endDate), 'MMM d')}</>
                          )}
                        </span>
                        <span>·</span>
                        <span>{event.eventType.name}</span>
                        {event.user && (
                          <>
                            <span>·</span>
                            <span>by {event.user.name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
