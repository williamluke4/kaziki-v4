'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { TaskCard } from '@/components/task-card'
import { TaskEditModal } from '@/components/task-edit-modal'
import { DepartmentHeader, LabelHeader } from '@/components/section-header'
import { groupTasksByDepartmentAndLabel, TaskWithGroupingInfo } from '@/lib/task-grouping'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { RecurrenceConfig } from '@/lib/types'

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
    recurrence: RecurrenceConfig | null
    scheduledTimes: string[]
    routine: { id: string; name: string }
    assignedDepartment: { id: string; name: string } | null
    assignedUser: { id: string; name: string } | null
    label: { id: string; name: string } | null
    isActive?: boolean
  }
  completedByUser: { id: string; name: string } | null
}

interface FullTask {
  id: string
  name: string
  description: string | null
  isActive: boolean
  recurrence: RecurrenceConfig
  scheduledTimes: string[]
  routine: { id: string; name: string }
  assignedDepartment: { id: string; name: string } | null
  assignedUser: { id: string; name: string } | null
  label: { id: string; name: string } | null
}

interface Routine {
  id: string
  name: string
  isActive: boolean
}

interface Department {
  id: string
  name: string
  labels: { id: string; name: string }[]
}

interface User {
  id: string
  name: string
  departments?: { id: string; name: string }[]
}

interface MyTasksClientProps {
  user: {
    id: string
    name: string
    role: string
    permissions: Record<string, boolean>
  }
  departments: Department[]
  routines: Routine[]
  users: User[]
}

export function MyTasksClient({ user, departments, routines, users }: MyTasksClientProps) {
  const [overdueInstances, setOverdueInstances] = useState<TaskInstance[]>([])
  const [todayInstances, setTodayInstances] = useState<TaskInstance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [completingId, setCompletingId] = useState<string | null>(null)

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<FullTask | null>(null)
  const [isLoadingTask, setIsLoadingTask] = useState(false)

  // Delete confirmation state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Permission check
  const canManageTasks = user.role === 'admin' || user.permissions?.canManageTasks

  const fetchInstances = useCallback(async () => {
    try {
      const response = await fetch('/api/instances/my')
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
  }, [])

  useEffect(() => {
    fetchInstances()
  }, [fetchInstances])

  const handleComplete = async (instanceId: string) => {
    setCompletingId(instanceId)

    const instance = [...overdueInstances, ...todayInstances].find(i => i.id === instanceId)
    const taskName = instance?.task.name || 'Task'

    try {
      const response = await fetch(`/api/instances/${instanceId}/complete`, {
        method: 'POST'
      })
      const data = await response.json()
      if (data.success) {
        setTodayInstances(prev =>
          prev.map(i => i.id === instanceId ? data.data : i)
        )
        setOverdueInstances(prev =>
          prev.filter(i => i.id !== instanceId)
        )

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

  const handleEdit = async (taskId: string) => {
    setIsLoadingTask(true)
    try {
      const response = await fetch('/api/tasks')
      const data = await response.json()
      if (data.success) {
        const task = data.data.find((t: FullTask) => t.id === taskId)
        if (task) {
          setEditingTask(task)
          setEditModalOpen(true)
        }
      }
    } catch (err) {
      console.error('Failed to fetch task:', err)
      toast.error('Failed to load task')
    } finally {
      setIsLoadingTask(false)
    }
  }

  const handleTaskSave = (updatedTask: FullTask) => {
    const updateInstances = (instances: TaskInstance[]) =>
      instances.map(i =>
        i.task.id === updatedTask.id
          ? {
              ...i,
              task: {
                ...i.task,
                name: updatedTask.name,
                description: updatedTask.description,
                recurrence: updatedTask.recurrence,
                scheduledTimes: updatedTask.scheduledTimes,
                routine: updatedTask.routine,
                assignedDepartment: updatedTask.assignedDepartment,
                assignedUser: updatedTask.assignedUser,
                label: updatedTask.label
              }
            }
          : i
      )

    setOverdueInstances(updateInstances)
    setTodayInstances(updateInstances)
    setEditingTask(null)
  }

  const handleDeleteRequest = (taskId: string) => {
    setDeletingTaskId(taskId)
    setDeleteConfirmOpen(true)
    setEditModalOpen(false)
  }

  const handleDeleteConfirm = async () => {
    if (!deletingTaskId) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/tasks/${deletingTaskId}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      if (data.success) {
        setOverdueInstances(prev => prev.filter(i => i.task.id !== deletingTaskId))
        setTodayInstances(prev => prev.filter(i => i.task.id !== deletingTaskId))
        toast.success('Task deleted')
        setDeleteConfirmOpen(false)
        setDeletingTaskId(null)
      } else {
        toast.error(data.error || 'Failed to delete task')
      }
    } catch (err) {
      console.error('Failed to delete task:', err)
      toast.error('Failed to delete task')
    } finally {
      setIsDeleting(false)
    }
  }

  // Check if task is daily recurring
  const isDailyTask = (instance: TaskInstance) => instance.task.recurrence?.type === 'daily'
  const isOnboardingTask = (instance: TaskInstance) => instance.task.routine?.name === 'Onboarding'

  // Filter overdue: exclude onboarding tasks AND daily recurring tasks
  const actualOverdue = overdueInstances.filter(i => !isOnboardingTask(i) && !isDailyTask(i))

  // Move onboarding and daily tasks from overdue to today's pending
  const overdueOnboarding = overdueInstances.filter(isOnboardingTask)
  const overdueDaily = overdueInstances.filter(i => isDailyTask(i) && !isOnboardingTask(i))

  const pendingToday = [
    ...overdueOnboarding,
    ...overdueDaily,
    ...todayInstances.filter(i => i.status === 'pending')
  ]
  const completedToday = todayInstances.filter(i => i.status === 'completed')

  // Convert TaskInstance to TaskWithGroupingInfo
  const instanceToGroupingInfo = (instance: TaskInstance): TaskWithGroupingInfo & { _instance: TaskInstance } => ({
    id: instance.task.id,
    name: instance.task.name,
    description: instance.task.description,
    scheduledTimes: instance.task.scheduledTimes,
    assignedDepartment: instance.task.assignedDepartment,
    assignedUser: instance.task.assignedUser,
    label: instance.task.label,
    _instance: instance
  })

  // Group each section
  const groupedOverdue = useMemo(() =>
    groupTasksByDepartmentAndLabel(actualOverdue.map(instanceToGroupingInfo)),
    [actualOverdue]
  )

  const groupedPendingToday = useMemo(() =>
    groupTasksByDepartmentAndLabel(pendingToday.map(instanceToGroupingInfo)),
    [pendingToday]
  )

  const groupedCompletedToday = useMemo(() =>
    groupTasksByDepartmentAndLabel(completedToday.map(instanceToGroupingInfo)),
    [completedToday]
  )

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toLowerCase()
  }

  const formatScheduledTime = (time: string) => {
    const [hours, minutes] = time.split(':')
    const h = parseInt(hours)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 || 12
    return `${h12}:${minutes} ${ampm}`
  }

  const getDisplayTime = (scheduledTimes: string[]) => {
    if (!scheduledTimes || scheduledTimes.length === 0) return undefined
    if (scheduledTimes.length === 1) return formatScheduledTime(scheduledTimes[0])
    return `${scheduledTimes.length} times`
  }

  const formatRecurrence = (recurrence: RecurrenceConfig | null) => {
    if (!recurrence) return undefined

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

    // Helper for ordinal numbers
    const ordinal = (n: number): string => {
      const s = ['th', 'st', 'nd', 'rd']
      const v = n % 100
      return n + (s[(v - 20) % 10] || s[v] || s[0])
    }

    switch (recurrence.type) {
      case 'daily':
        return 'Daily'
      case 'weekly':
        const days = (recurrence.daysOfWeek || [])
          .sort((a, b) => a - b)
          .map(d => dayNames[d])
          .join(', ')
        return days ? `Weekly: ${days}` : 'Weekly'
      case 'monthly':
        const dayOfMonth = recurrence.dayOfMonth || 1
        return `Monthly on ${ordinal(dayOfMonth)}`
      case 'custom':
        const interval = recurrence.interval || 1
        const unit = recurrence.unit || 'days'
        const unitLabel = interval === 1 ? unit.slice(0, -1) : unit
        return `Every ${interval} ${unitLabel}`
      case 'once':
        return 'One-time'
      default:
        return undefined
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold">
          <span className="text-foreground">Hi </span>
          <span className="text-blue-600 dark:text-accent">{user.name.split(' ')[0]}</span>
        </h1>
        <p className="text-muted-foreground">Here&apos;s what needs doing today</p>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-12 text-muted-foreground">
          Loading tasks...
        </div>
      )}

      {/* Empty state */}
      {!isLoading && actualOverdue.length === 0 && pendingToday.length === 0 && completedToday.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No personal tasks yet.</p>
            {(user.role === 'admin' || user.permissions.canManageTasks) && (
              <p className="text-muted-foreground text-sm mb-4">
                Visit the <Link href="/tasks" className="text-blue-600 dark:text-blue-400 hover:underline">Manage Tasks</Link> area to see tasks for your whole organization or create a personal task.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Overdue */}
      {actualOverdue.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-red-600 dark:text-red-400 mb-3">
            OVERDUE ({actualOverdue.length})
          </h2>
          <div className="space-y-1">
            {groupedOverdue.map((deptGroup) => (
              <div key={deptGroup.departmentId || 'unassigned'}>
                <DepartmentHeader name={deptGroup.departmentName || 'Unassigned'} />
                {deptGroup.labelGroups.map((labelGroup) => (
                  <div key={labelGroup.labelId || 'no-label'}>
                    {labelGroup.labelName && (
                      <LabelHeader name={labelGroup.labelName} />
                    )}
                    <div className="space-y-3">
                      {labelGroup.tasks.map((task) => {
                        const instance = (task as TaskWithGroupingInfo & { _instance: TaskInstance })._instance
                        return (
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
                            taskId={instance.task.id}
                            canEdit={canManageTasks}
                            onEdit={handleEdit}
                            onDelete={handleDeleteRequest}
                          />
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Today - Pending */}
      {pendingToday.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">
            TODAY ({pendingToday.length})
          </h2>
          <div className="space-y-1">
            {groupedPendingToday.map((deptGroup) => (
              <div key={deptGroup.departmentId || 'unassigned'}>
                <DepartmentHeader name={deptGroup.departmentName || 'Unassigned'} />
                {deptGroup.labelGroups.map((labelGroup) => (
                  <div key={labelGroup.labelId || 'no-label'}>
                    {labelGroup.labelName && (
                      <LabelHeader name={labelGroup.labelName} />
                    )}
                    <div className="space-y-3">
                      {labelGroup.tasks.map((task) => {
                        const instance = (task as TaskWithGroupingInfo & { _instance: TaskInstance })._instance
                        return (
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
                            taskId={instance.task.id}
                            canEdit={canManageTasks}
                            onEdit={handleEdit}
                            onDelete={handleDeleteRequest}
                          />
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Today - Completed */}
      {completedToday.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">
            COMPLETED TODAY ({completedToday.length})
          </h2>
          <div className="space-y-1">
            {groupedCompletedToday.map((deptGroup) => (
              <div key={deptGroup.departmentId || 'unassigned'}>
                <DepartmentHeader name={deptGroup.departmentName || 'Unassigned'} />
                {deptGroup.labelGroups.map((labelGroup) => (
                  <div key={labelGroup.labelId || 'no-label'}>
                    {labelGroup.labelName && (
                      <LabelHeader name={labelGroup.labelName} />
                    )}
                    <div className="space-y-3">
                      {labelGroup.tasks.map((task) => {
                        const instance = (task as TaskWithGroupingInfo & { _instance: TaskInstance })._instance
                        return (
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
                            taskId={instance.task.id}
                            canEdit={canManageTasks}
                            onEdit={handleEdit}
                            onDelete={handleDeleteRequest}
                          />
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task Edit Modal */}
      <TaskEditModal
        task={editingTask}
        departments={departments}
        routines={routines}
        users={users}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onSave={handleTaskSave}
        onDelete={handleDeleteRequest}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this task and all its scheduled instances.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Loading indicator for task fetch */}
      {isLoadingTask && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-card rounded-lg p-4 flex items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading task...</span>
          </div>
        </div>
      )}
    </div>
  )
}
