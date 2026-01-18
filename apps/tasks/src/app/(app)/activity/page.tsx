'use client'

import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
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
  CalendarDays,
  AlertTriangle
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

interface MissedTask {
  id: string
  taskId: string
  taskName: string
  dueDate: string
  assignedTo: string
  assignedDepartment: { id: string; name: string } | null
  assignedUser: { id: string; name: string } | null
  routine: { id: string; name: string } | null
}

interface FilterOption {
  id: string
  name: string
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  task_completed: <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />,
  task_created: <Plus className="w-4 h-4 text-blue-500 dark:text-blue-400" />,
  task_deleted: <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />,
  routine_created: <Plus className="w-4 h-4 text-blue-500 dark:text-blue-400" />,
  routine_deleted: <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />,
  routine_toggled: <ToggleLeft className="w-4 h-4 text-amber-500 dark:text-amber-400" />,
  user_invited: <UserPlus className="w-4 h-4 text-purple-500 dark:text-purple-400" />,
  user_joined: <UserPlus className="w-4 h-4 text-green-500 dark:text-green-400" />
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
  const searchParams = useSearchParams()
  const initialTab = searchParams?.get('tab') || 'tasks'

  const [activeTab, setActiveTab] = useState(initialTab)
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingEvents, setIsLoadingEvents] = useState(false)
  const [filter, setFilter] = useState('last7days')
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Missed tasks state
  const [missedTasks, setMissedTasks] = useState<MissedTask[]>([])
  const [isLoadingMissed, setIsLoadingMissed] = useState(false)
  const [missedFilter, setMissedFilter] = useState('last7days')
  const [missedDepartmentFilter, setMissedDepartmentFilter] = useState<string>('all')
  const [missedUserFilter, setMissedUserFilter] = useState<string>('all')
  const [missedNextCursor, setMissedNextCursor] = useState<string | null>(null)
  const [missedHasMore, setMissedHasMore] = useState(false)
  const [isLoadingMoreMissed, setIsLoadingMoreMissed] = useState(false)
  const [filterOptions, setFilterOptions] = useState<{ departments: FilterOption[]; users: FilterOption[] }>({
    departments: [],
    users: []
  })

  useEffect(() => {
    fetchActivity()
  }, [filter])

  useEffect(() => {
    if (activeTab === 'calendar') {
      fetchCalendarEvents()
    }
    if (activeTab === 'missed') {
      fetchMissedTasks()
    }
  }, [activeTab, filter])

  // Refetch missed tasks when filters change
  useEffect(() => {
    if (activeTab === 'missed') {
      fetchMissedTasks()
    }
  }, [missedFilter, missedDepartmentFilter, missedUserFilter])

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

  const fetchMissedTasks = async (cursor?: string) => {
    if (!cursor) {
      setIsLoadingMissed(true)
    } else {
      setIsLoadingMoreMissed(true)
    }

    try {
      const params = new URLSearchParams({ filter: missedFilter })
      if (missedDepartmentFilter !== 'all') {
        params.set('departmentId', missedDepartmentFilter)
      }
      if (missedUserFilter !== 'all') {
        params.set('userId', missedUserFilter)
      }
      if (cursor) {
        params.set('cursor', cursor)
      }

      const response = await fetch(`/api/activity/missed?${params.toString()}`)
      const data = await response.json()

      if (data.success) {
        if (cursor) {
          setMissedTasks(prev => [...prev, ...data.data.entries])
        } else {
          setMissedTasks(data.data.entries)
        }
        setMissedNextCursor(data.data.nextCursor)
        setMissedHasMore(data.data.hasMore)
        if (data.data.filters) {
          setFilterOptions(data.data.filters)
        }
      }
    } catch (err) {
      console.error('Failed to fetch missed tasks:', err)
    } finally {
      setIsLoadingMissed(false)
      setIsLoadingMoreMissed(false)
    }
  }

  const loadMoreMissed = () => {
    if (missedNextCursor) {
      fetchMissedTasks(missedNextCursor)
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
          <h1 className="text-xl font-semibold text-foreground">Activity</h1>
          <p className="text-muted-foreground">Recent activity in your organization</p>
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
          <TabsTrigger value="missed">Missed Tasks</TabsTrigger>
          <TabsTrigger value="calendar">Calendar Events</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="mt-4">
          {isLoading && (
            <div className="text-center py-12 text-muted-foreground">
              Loading activity...
            </div>
          )}

          {!isLoading && entries.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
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
                      {ACTION_ICONS[entry.action] || <Clock className="w-4 h-4 text-muted-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground">
                        {getActionDescription(entry)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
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

        <TabsContent value="missed" className="mt-4">
          {/* Missed Tasks Filters */}
          <div className="flex flex-wrap gap-2 mb-4">
            <Select value={missedFilter} onValueChange={setMissedFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last7days">Last 7 days</SelectItem>
                <SelectItem value="last30days">Last 30 days</SelectItem>
              </SelectContent>
            </Select>

            <Select value={missedDepartmentFilter} onValueChange={setMissedDepartmentFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {filterOptions.departments.map(dept => (
                  <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={missedUserFilter} onValueChange={setMissedUserFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {filterOptions.users.map(user => (
                  <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoadingMissed && (
            <div className="text-center py-12 text-muted-foreground">
              Loading missed tasks...
            </div>
          )}

          {!isLoadingMissed && missedTasks.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  No missed tasks in this time period. 🎉
                </p>
              </CardContent>
            </Card>
          )}

          {missedTasks.length > 0 && (
            <div className="space-y-2">
              {missedTasks.map((task) => (
                <Card key={task.id}>
                  <CardContent className="py-3 flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground font-medium">
                        {task.taskName}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span>Due: {format(new Date(task.dueDate), 'MMM d, yyyy')}</span>
                        <span>·</span>
                        <span>{task.assignedTo}</span>
                        {task.routine && (
                          <>
                            <span>·</span>
                            <span>{task.routine.name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {missedHasMore && (
                <div className="text-center pt-4">
                  <Button
                    variant="outline"
                    onClick={loadMoreMissed}
                    disabled={isLoadingMoreMissed}
                  >
                    {isLoadingMoreMissed ? 'Loading...' : 'Load more'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="calendar" className="mt-4">
          {isLoadingEvents && (
            <div className="text-center py-12 text-muted-foreground">
              Loading calendar events...
            </div>
          )}

          {!isLoadingEvents && calendarEvents.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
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
                      <p className="text-sm text-foreground font-medium">
                        {event.title}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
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
