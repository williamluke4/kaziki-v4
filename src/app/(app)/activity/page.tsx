'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
  Clock
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface LogEntry {
  id: string
  action: string
  entityType: string
  entityId: string
  details: Record<string, unknown>
  createdAt: string
  user: { id: string; name: string }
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
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState('last7days')
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    fetchActivity()
  }, [filter])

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
          <h1 className="text-2xl font-bold text-slate-900">Activity</h1>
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
    </div>
  )
}
