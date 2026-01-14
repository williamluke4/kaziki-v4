'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { SwipeableTask } from '@/components/swipeable-task'
import { toast } from 'sonner'
import { X, Eye, Building2, Users, LayoutList, CheckSquare } from 'lucide-react'

interface TaskInstance {
  id: string
  dueDate: string
  status: 'pending' | 'completed' | 'incomplete'
  completedAt: string | null
  task: {
    id: string
    name: string
    description: string | null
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
  checklist: {
    hasDepartment: boolean
    hasInvitedTeamMember: boolean
    hasAddedTeamMember: boolean  // True when team has more than 1 member
    hasRoutine: boolean
    hasTask: boolean
  }
  showChecklist: boolean
  users: { id: string; name: string }[]
}

export function DashboardClient({ user, checklist, showChecklist, users }: DashboardClientProps) {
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

  const pendingToday = todayInstances.filter(i => i.status === 'pending')
  const completedToday = todayInstances.filter(i => i.status === 'completed')

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toLowerCase()
  }

  const isTimedTask = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.getHours() !== 0 || date.getMinutes() !== 0
  }

  const formatDueTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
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
            <span className="text-blue-600">{viewingAsUser ? viewingAsUser.name : user.name}</span>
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

      {/* Setup Checklist - must be completed in order */}
      {showChecklist && !viewingAsUser && (
        <Card className="rounded-xl border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Getting started</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {/* Step 1: Create a department */}
            <Link
              href="/departments"
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                checklist.hasDepartment
                  ? 'bg-slate-50 opacity-60'
                  : 'hover:bg-slate-50 hover:shadow-sm'
              }`}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                checklist.hasDepartment ? 'bg-green-100' : 'bg-blue-100'
              }`}>
                <Building2 className={`w-6 h-6 ${checklist.hasDepartment ? 'text-green-600' : 'text-blue-600'}`} />
              </div>
              <div>
                <p className={`font-medium ${checklist.hasDepartment ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                  Create a department
                </p>
                <p className="text-sm text-slate-500">Organize your team</p>
              </div>
            </Link>

            {/* Step 2: Create a routine (requires department) */}
            {checklist.hasDepartment ? (
              <Link
                href="/routines"
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                  checklist.hasRoutine
                    ? 'bg-slate-50 opacity-60'
                    : 'hover:bg-slate-50 hover:shadow-sm'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  checklist.hasRoutine ? 'bg-green-100' : 'bg-amber-100'
                }`}>
                  <LayoutList className={`w-6 h-6 ${checklist.hasRoutine ? 'text-green-600' : 'text-amber-600'}`} />
                </div>
                <div>
                  <p className={`font-medium ${checklist.hasRoutine ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                    Create a routine
                  </p>
                  <p className="text-sm text-slate-500">Group your tasks</p>
                </div>
              </Link>
            ) : (
              <div className="flex items-center gap-4 p-4 rounded-xl border opacity-40 cursor-not-allowed">
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-slate-100">
                  <LayoutList className="w-6 h-6 text-slate-400" />
                </div>
                <div>
                  <p className="font-medium text-slate-400">Create a routine</p>
                  <p className="text-sm text-slate-400">Complete step 1 first</p>
                </div>
              </div>
            )}

            {/* Step 3: Add a team member (requires routine) */}
            {checklist.hasRoutine ? (
              <Link
                href="/team"
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                  checklist.hasAddedTeamMember
                    ? 'bg-slate-50 opacity-60'
                    : 'hover:bg-slate-50 hover:shadow-sm'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  checklist.hasAddedTeamMember ? 'bg-green-100' : 'bg-purple-100'
                }`}>
                  <Users className={`w-6 h-6 ${checklist.hasAddedTeamMember ? 'text-green-600' : 'text-purple-600'}`} />
                </div>
                <div>
                  <p className={`font-medium ${checklist.hasAddedTeamMember ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                    Add a team member
                  </p>
                  <p className="text-sm text-slate-500">Add your colleagues</p>
                </div>
              </Link>
            ) : (
              <div className="flex items-center gap-4 p-4 rounded-xl border opacity-40 cursor-not-allowed">
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-slate-100">
                  <Users className="w-6 h-6 text-slate-400" />
                </div>
                <div>
                  <p className="font-medium text-slate-400">Add a team member</p>
                  <p className="text-sm text-slate-400">Complete step 2 first</p>
                </div>
              </div>
            )}

            {/* Step 4: Add your first task (requires team member added) */}
            {checklist.hasAddedTeamMember ? (
              <Link
                href="/tasks"
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                  checklist.hasTask
                    ? 'bg-slate-50 opacity-60'
                    : 'hover:bg-slate-50 hover:shadow-sm'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  checklist.hasTask ? 'bg-green-100' : 'bg-green-100'
                }`}>
                  <CheckSquare className={`w-6 h-6 ${checklist.hasTask ? 'text-green-600' : 'text-green-600'}`} />
                </div>
                <div>
                  <p className={`font-medium ${checklist.hasTask ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                    Add your first task
                  </p>
                  <p className="text-sm text-slate-500">Start tracking work</p>
                </div>
              </Link>
            ) : (
              <div className="flex items-center gap-4 p-4 rounded-xl border opacity-40 cursor-not-allowed">
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-slate-100">
                  <CheckSquare className="w-6 h-6 text-slate-400" />
                </div>
                <div>
                  <p className="font-medium text-slate-400">Add your first task</p>
                  <p className="text-sm text-slate-400">Complete step 3 first</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-12 text-slate-500">
          Loading tasks...
        </div>
      )}

      {/* Empty state */}
      {!isLoading && overdueInstances.length === 0 && todayInstances.length === 0 && (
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
      {overdueInstances.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-red-600 mb-3">
            OVERDUE ({overdueInstances.length})
          </h2>
          <div className="space-y-2">
            {overdueInstances.map((instance) => (
              <SwipeableTask
                key={instance.id}
                name={instance.task.name}
                assignee={`${instance.task.assignedDepartment?.name || instance.task.assignedUser?.name} · Due ${new Date(instance.dueDate).toLocaleDateString()}${isTimedTask(instance.dueDate) ? ` at ${formatDueTime(instance.dueDate)}` : ''}`}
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
          <div className="space-y-2">
            {pendingToday.map((instance) => (
              <SwipeableTask
                key={instance.id}
                name={instance.task.name}
                assignee={instance.task.assignedDepartment?.name || instance.task.assignedUser?.name || ''}
                dueTime={isTimedTask(instance.dueDate) ? formatDueTime(instance.dueDate) : undefined}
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
          <div className="space-y-2">
            {completedToday.map((instance) => (
              <Card key={instance.id} className="opacity-60">
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-slate-500 line-through">{instance.task.name}</p>
                      <p className="text-sm text-slate-400">
                        Completed by {instance.completedByUser?.name} · {formatTime(instance.completedAt!)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
