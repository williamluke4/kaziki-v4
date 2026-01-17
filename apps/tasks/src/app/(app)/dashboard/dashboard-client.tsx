'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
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
import { X, Eye, Loader2, AlertTriangle, Trophy, TrendingDown } from 'lucide-react'
import { RecurrenceConfig } from '@/lib/types'

interface MissedTask {
  id: string
  taskName: string
  dueDate: string
  assignedTo: string
  routine: string
}

interface StaffPerformance {
  userId: string
  userName: string
  totalAssigned: number
  completedOnTime: number
  completedLate: number
  missed: number
  performanceScore: number
}

interface AdminStats {
  missedTasksYesterday: MissedTask[]
  staffRankings: {
    topPerformers: StaffPerformance[]
    lowerPerformers: StaffPerformance[]
    allStaff: StaffPerformance[]
  }
}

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

// Full task for editing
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

interface DashboardClientProps {
  user: {
    id: string
    name: string
    role: string
    permissions: Record<string, boolean>
  }
  departments: Department[]
  routines: Routine[]
}

export function DashboardClient({ user, departments, routines }: DashboardClientProps) {
  const [overdueInstances, setOverdueInstances] = useState<TaskInstance[]>([])
  const [todayInstances, setTodayInstances] = useState<TaskInstance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [completingId, setCompletingId] = useState<string | null>(null)

  // Admin stats state
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)

  // View as department state
  const [viewingAsDepartmentId, setViewingAsDepartmentId] = useState<string>('')
  const viewingAsDepartment = departments.find(d => d.id === viewingAsDepartmentId)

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
      const url = viewingAsDepartmentId
        ? `/api/instances/my?viewAsDepartmentId=${viewingAsDepartmentId}`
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
  }, [viewingAsDepartmentId])

  useEffect(() => {
    fetchInstances()
  }, [fetchInstances])

  // Fetch admin stats for admin users
  useEffect(() => {
    if (user.role !== 'admin') return

    const fetchAdminStats = async () => {
      try {
        const response = await fetch('/api/admin/dashboard-stats')
        const data = await response.json()
        if (data.success) {
          setAdminStats(data.data)
        }
      } catch (err) {
        console.error('Failed to fetch admin stats:', err)
      }
    }

    fetchAdminStats()
  }, [user.role])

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

  // Handle edit - fetch full task data and open modal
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

  // Handle task save from edit modal
  const handleTaskSave = (updatedTask: FullTask) => {
    // Update all instances that have this task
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

  // Handle delete from edit modal - show confirmation
  const handleDeleteRequest = (taskId: string) => {
    setDeletingTaskId(taskId)
    setDeleteConfirmOpen(true)
    setEditModalOpen(false)
  }

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deletingTaskId) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/tasks/${deletingTaskId}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      if (data.success) {
        // Remove all instances for this task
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

  // Check if task is daily recurring - daily tasks should not be overdue
  const isDailyTask = (instance: TaskInstance) => instance.task.recurrence?.type === 'daily'

  // Onboarding tasks should never show as overdue - move them to today
  const isOnboardingTask = (instance: TaskInstance) => instance.task.routine?.name === 'Onboarding'

  // Filter overdue: exclude onboarding tasks AND daily recurring tasks
  const actualOverdue = overdueInstances.filter(i => !isOnboardingTask(i) && !isDailyTask(i))

  // Move onboarding and daily tasks from overdue to today's pending
  const overdueOnboarding = overdueInstances.filter(isOnboardingTask)
  const overdueDaily = overdueInstances.filter(i => isDailyTask(i) && !isOnboardingTask(i))

  const pendingToday = [
    ...overdueOnboarding, // Put overdue onboarding tasks first
    ...overdueDaily, // Then overdue daily tasks (they just roll to today)
    ...todayInstances.filter(i => i.status === 'pending')
  ]
  const completedToday = todayInstances.filter(i => i.status === 'completed')

  // Convert TaskInstance to TaskWithGroupingInfo for grouping utility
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

  // Group each section by department → label → time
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
      {/* View as Department Banner */}
      {viewingAsDepartment && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-800">
            <Eye className="w-4 h-4" />
            <span className="text-sm font-medium">Viewing {viewingAsDepartment.name} tasks</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewingAsDepartmentId('')}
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
            <span className="text-blue-600">{user.name.split(' ')[0]}</span>
          </h1>
          <p className="text-slate-500">
            {viewingAsDepartment
              ? `${viewingAsDepartment.name} tasks for today`
              : "Here's what needs doing today"
            }
          </p>
        </div>

        {/* Admin view as department dropdown */}
        {isAdmin && departments.length > 0 && !viewingAsDepartment && (
          <Select value={viewingAsDepartmentId} onValueChange={setViewingAsDepartmentId}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="View as department..." />
            </SelectTrigger>
            <SelectContent>
              {departments.map(d => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Admin Dashboard Summary */}
      {isAdmin && adminStats && !viewingAsDepartment && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Missed Tasks Yesterday */}
          {adminStats.missedTasksYesterday.length > 0 && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-slate-700">
                    Missed Yesterday ({adminStats.missedTasksYesterday.length})
                  </h3>
                </div>
                <ul className="space-y-2">
                  {adminStats.missedTasksYesterday.slice(0, 5).map((task) => (
                    <li key={task.id} className="text-sm">
                      <span className="font-medium text-slate-800">{task.taskName}</span>
                      <span className="text-slate-400 ml-2">• {task.assignedTo}</span>
                    </li>
                  ))}
                  {adminStats.missedTasksYesterday.length > 5 && (
                    <li className="text-xs text-slate-400">
                      +{adminStats.missedTasksYesterday.length - 5} more
                    </li>
                  )}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Staff Rankings */}
          {adminStats.staffRankings.allStaff.length > 0 && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-slate-700">Staff Performance (30 days)</h3>
                </div>

                {/* Top Performers */}
                {adminStats.staffRankings.topPerformers.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-slate-400 mb-1">Top Performers</p>
                    <ul className="space-y-1">
                      {adminStats.staffRankings.topPerformers.map((staff, index) => (
                        <li key={staff.userId} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">{index + 1}.</span>
                            <span className="font-medium text-slate-800">{staff.userName}</span>
                          </span>
                          <span className="text-green-600 font-medium">{staff.performanceScore}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Lower Performers */}
                {adminStats.staffRankings.lowerPerformers.length > 0 && (
                  <div>
                    <p className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <TrendingDown className="w-3 h-3" />
                      Needs Improvement
                    </p>
                    <ul className="space-y-1">
                      {adminStats.staffRankings.lowerPerformers.map((staff) => (
                        <li key={staff.userId} className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-600">{staff.userName}</span>
                          <span className="text-amber-600 font-medium">{staff.performanceScore}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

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
              {viewingAsDepartment
                ? `No tasks assigned to ${viewingAsDepartment.name} today.`
                : 'No personal tasks yet.'
              }
            </p>
            {!viewingAsDepartment && (user.role === 'admin' || user.permissions.canManageTasks) && (
              <p className="text-slate-400 text-sm mb-4">
                Visit the <Link href="/tasks" className="text-blue-600 hover:underline">Manage Tasks</Link> area to see tasks for your whole organization or create a personal task.
              </p>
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
          <h2 className="text-sm font-medium text-slate-600 mb-3">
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
          <h2 className="text-sm font-medium text-slate-400 mb-3">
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
          <div className="bg-white rounded-lg p-4 flex items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading task...</span>
          </div>
        </div>
      )}
    </div>
  )
}
