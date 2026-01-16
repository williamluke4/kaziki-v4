'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { TaskCard } from '@/components/task-card'
import { toast } from 'sonner'
import { X, Eye } from 'lucide-react'

interface TaskInstance {
  id: string
  dueDate: string
  status: 'pending' | 'completed' | 'incomplete'
  completedAt: string | null
  task: {
    id: string
    name: string
    description: string | null
    link: string | null
    recurrence: { type: string; sortOrder?: number } | null
    scheduledTimes: string[]
    routine: { id: string; name: string }
    assignedDepartment: { id: string; name: string } | null
    assignedUser: { id: string; name: string } | null
    label: { id: string; name: string } | null
  }
  completedByUser: { id: string; name: string } | null
}

interface DashboardClientProps {
  user: {
    id: string
    name: string
    role: string
    permissions: Record<string, boolean>
  }
  users: { id: string; name: string }[]
}

export function DashboardClient({ user, users }: DashboardClientProps) {
  const [overdueInstances, setOverdueInstances] = useState<TaskInstance[]>([])
  const [todayInstances, setTodayInstances] = useState<TaskInstance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [completingId, setCompletingId] = useState<string | null>(null)

  // Impersonation state
  const [viewingAsUserId, setViewingAsUserId] = useState<string>('')
  const viewingAsUser = users.find(u => u.id === viewingAsUserId)

  const fetchInstances = useCallback(async () => {
    try {
      const url = viewingAsUserId
        ? `/api/instances/my?viewAsUserId=${viewingAsUserId}`
        : '/api/instances/my'
      const response = await fetch(url)
      const data = await response.json()
      if (data.success) {
        setOverdueInstances(data.data.overdue)
        setTodayInstances(data.data.today)
      }
    } catch (err) {
      console.error('Failed to fetch instances:', err)
    } finally {
      setIsLoading(false)
    }
  }, [viewingAsUserId])

  useEffect(() => {
    fetchInstances()
  }, [fetchInstances])

  const handleComplete = async (instanceId: string) => {
    setCompletingId(instanceId)

    // Find the instance being completed
    const instance = [...overdueInstances, ...todayInstances].find(i => i.id === instanceId)
    const taskName = instance?.task.name || 'Task'

    try {
      const response = await fetch(`/api/instances/${instanceId}/complete`, {
        method: 'POST'
      })
      const data = await response.json()
      if (data.success) {
        // Update state
        setTodayInstances(prev =>
          prev.map(i => i.id === instanceId ? data.data : i)
        )
        setOverdueInstances(prev =>
          prev.filter(i => i.id !== instanceId)
        )

        // Show toast with undo option
        toast.success(`Completed: ${taskName}`, {
          duration: 5000,
          action: {
            label: 'Undo',
            onClick: () => handleUndo(instanceId)
          }
        })
      }
    } catch (err) {
      console.error('Failed to complete task:', err)
      toast.error('Failed to complete task')
    } finally {
      setCompletingId(null)
    }
  }

  const handleUndo = async (instanceId: string) => {
    try {
      const response = await fetch(`/api/instances/${instanceId}/uncomplete`, {
        method: 'POST'
      })
      const data = await response.json()
      if (data.success) {
        // Update state - move back to pending
        setTodayInstances(prev =>
          prev.map(i => i.id === instanceId ? data.data : i)
        )
        toast.success('Task restored')
      }
    } catch (err) {
      console.error('Failed to undo completion:', err)
      toast.error('Failed to undo')
    }
  }

  // Onboarding tasks should never show as overdue - move them to today
  const isOnboardingTask = (instance: TaskInstance) => instance.task.routine?.name === 'Onboarding'

  // Filter overdue: exclude onboarding tasks
  const actualOverdue = overdueInstances.filter(i => !isOnboardingTask(i))

  // Move onboarding tasks from overdue to today's pending
  const overdueOnboarding = overdueInstances.filter(isOnboardingTask)

  const pendingToday = [
    ...overdueOnboarding, // Put overdue onboarding tasks first
    ...todayInstances.filter(i => i.status === 'pending')
  ]
  const completedToday = todayInstances.filter(i => i.status === 'completed')

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toLowerCase()
  }

  // Format scheduled time for display
  const formatScheduledTime = (time: string) => {
    const [hours, minutes] = time.split(':')
    const h = parseInt(hours)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 || 12
    return `${h12}:${minutes} ${ampm}`
  }

  // Get the display time from scheduledTimes array
  const getDisplayTime = (scheduledTimes: string[]) => {
    if (!scheduledTimes || scheduledTimes.length === 0) return undefined
    if (scheduledTimes.length === 1) return formatScheduledTime(scheduledTimes[0])
    return `${scheduledTimes.length} times`
  }

  // Format recurrence for display
  const formatRecurrence = (recurrence: { type: string } | null) => {
    if (!recurrence) return undefined
    const type = recurrence.type
    switch (type) {
      case 'daily': return 'Daily'
      case 'weekdays': return 'Weekdays'
      case 'weekly': return 'Weekly'
      case 'monthly': return 'Monthly'
      case 'custom': return 'Custom'
      case 'once': return 'One-time'
      default: return undefined
    }
  }

  const isAdmin = user.role === 'admin'

  return (
    <div className="space-y-6">
      {/* Impersonation Banner */}
      {viewingAsUser && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-800">
            <Eye className="w-4 h-4" />
            <span className="text-sm font-medium">Viewing as {viewingAsUser.name}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewingAsUserId('')}
            className="text-amber-800 hover:text-amber-900 hover:bg-amber-100"
          >
            <X className="w-4 h-4 mr-1" />
            Exit
          </Button>
        </div>
      )}

      {/* Welcome */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            <span className="text-gray-900">Hi </span>
            <span className="text-blue-600">{(viewingAsUser ? viewingAsUser.name : user.name).split(' ')[0]}</span>
          </h1>
          <p className="text-slate-500">Here&apos;s what needs doing today</p>
        </div>

        {/* Admin impersonation dropdown */}
        {isAdmin && users.length > 1 && !viewingAsUser && (
          <Select value={viewingAsUserId} onValueChange={setViewingAsUserId}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="View as..." />
            </SelectTrigger>
            <SelectContent>
              {users.filter(u => u.id !== user.id).map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-12 text-slate-500">
          Loading tasks...
        </div>
      )}

      {/* Empty state - only show when there are truly no tasks (including onboarding) */}
      {!isLoading && actualOverdue.length === 0 && pendingToday.length === 0 && completedToday.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500 mb-4">
              {viewingAsUser
                ? `No tasks assigned to ${viewingAsUser.name} today.`
                : 'No tasks yet. Once you create routines and tasks, they\'ll appear here.'
              }
            </p>
            {!viewingAsUser && (user.role === 'admin' || user.permissions.canManageTasks) && (
              <Button asChild>
                <Link href="/tasks">Create your first task</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Overdue */}
      {actualOverdue.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-red-600 mb-3">
            OVERDUE ({actualOverdue.length})
          </h2>
          <div className="space-y-3">
            {actualOverdue.map((instance) => (
              <TaskCard
                key={instance.id}
                name={instance.task.name}
                assignee={instance.task.assignedDepartment?.name || instance.task.assignedUser?.name}
                description={instance.task.description || undefined}
                recurrence={formatRecurrence(instance.task.recurrence)}
                label={instance.task.label?.name}
                dueTime={getDisplayTime(instance.task.scheduledTimes)}
                isOverdue
                isCompleting={completingId === instance.id}
                onComplete={() => handleComplete(instance.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Today - Pending */}
      {pendingToday.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-slate-600 mb-3">
            TODAY ({pendingToday.length})
          </h2>
          <div className="space-y-3">
            {pendingToday.map((instance) => (
              <TaskCard
                key={instance.id}
                name={instance.task.name}
                assignee={instance.task.assignedDepartment?.name || instance.task.assignedUser?.name}
                description={instance.task.description || undefined}
                recurrence={formatRecurrence(instance.task.recurrence)}
                label={instance.task.label?.name}
                dueTime={getDisplayTime(instance.task.scheduledTimes)}
                isCompleting={completingId === instance.id}
                onComplete={() => handleComplete(instance.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Today - Completed */}
      {completedToday.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-slate-400 mb-3">
            COMPLETED TODAY ({completedToday.length})
          </h2>
          <div className="space-y-3">
            {completedToday.map((instance) => (
              <TaskCard
                key={instance.id}
                name={instance.task.name}
                assignee={instance.task.assignedDepartment?.name || instance.task.assignedUser?.name}
                description={instance.task.description || undefined}
                recurrence={formatRecurrence(instance.task.recurrence)}
                label={instance.task.label?.name}
                dueTime={getDisplayTime(instance.task.scheduledTimes)}
                isCompleted
                completedBy={instance.completedByUser?.name}
                completedAt={formatTime(instance.completedAt!)}
                onComplete={() => handleUndo(instance.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
