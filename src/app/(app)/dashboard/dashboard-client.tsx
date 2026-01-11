'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'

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
    hasRoutine: boolean
    hasTask: boolean
  }
  showChecklist: boolean
}

export function DashboardClient({ user, checklist, showChecklist }: DashboardClientProps) {
  const [overdueInstances, setOverdueInstances] = useState<TaskInstance[]>([])
  const [todayInstances, setTodayInstances] = useState<TaskInstance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [completingId, setCompletingId] = useState<string | null>(null)

  useEffect(() => {
    fetchInstances()
  }, [])

  const fetchInstances = async () => {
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
  }

  const handleComplete = async (instanceId: string) => {
    setCompletingId(instanceId)
    try {
      const response = await fetch(`/api/instances/${instanceId}/complete`, {
        method: 'POST'
      })
      const data = await response.json()
      if (data.success) {
        // Move to completed in today's list
        setTodayInstances(prev =>
          prev.map(i => i.id === instanceId ? data.data : i)
        )
        setOverdueInstances(prev =>
          prev.filter(i => i.id !== instanceId)
        )
      }
    } catch (err) {
      console.error('Failed to complete task:', err)
    } finally {
      setCompletingId(null)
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

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hi {user.name}</h1>
        <p className="text-slate-500">Here&apos;s what needs doing today</p>
      </div>

      {/* Setup Checklist */}
      {showChecklist && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Getting started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/departments"
              className={`flex items-center gap-3 ${checklist.hasDepartment ? 'text-slate-400' : 'text-slate-700 hover:text-slate-900'}`}
            >
              <Checkbox checked={checklist.hasDepartment} disabled />
              <span>Create a department</span>
            </Link>
            <Link
              href="/team"
              className={`flex items-center gap-3 ${checklist.hasInvitedTeamMember ? 'text-slate-400' : 'text-slate-700 hover:text-slate-900'}`}
            >
              <Checkbox checked={checklist.hasInvitedTeamMember} disabled />
              <span>Invite a team member</span>
            </Link>
            <Link
              href="/routines"
              className={`flex items-center gap-3 ${checklist.hasRoutine ? 'text-slate-400' : 'text-slate-700 hover:text-slate-900'}`}
            >
              <Checkbox checked={checklist.hasRoutine} disabled />
              <span>Create a routine</span>
            </Link>
            <Link
              href="/tasks"
              className={`flex items-center gap-3 ${checklist.hasTask ? 'text-slate-400' : 'text-slate-700 hover:text-slate-900'}`}
            >
              <Checkbox checked={checklist.hasTask} disabled />
              <span>Add your first task</span>
            </Link>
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
              No tasks yet. Once you create routines and tasks, they&apos;ll appear here.
            </p>
            {(user.role === 'admin' || user.permissions.canManageTasks) && (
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
              <Card key={instance.id} className="border-red-200 bg-red-50">
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleComplete(instance.id)}
                      disabled={completingId === instance.id}
                      className="w-6 h-6 rounded-full border-2 border-red-400 hover:bg-red-100 flex items-center justify-center"
                    >
                      {completingId === instance.id && (
                        <div className="w-3 h-3 rounded-full border-2 border-red-400 border-t-transparent animate-spin" />
                      )}
                    </button>
                    <div>
                      <p className="font-medium text-slate-900">{instance.task.name}</p>
                      <p className="text-sm text-slate-500">
                        {instance.task.assignedDepartment?.name || instance.task.assignedUser?.name}
                        {' · '}
                        Due {new Date(instance.dueDate).toLocaleDateString()}
                        {isTimedTask(instance.dueDate) && ` at ${formatDueTime(instance.dueDate)}`}
                      </p>
                    </div>
                  </div>
                  <Badge variant="destructive">Overdue</Badge>
                </CardContent>
              </Card>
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
              <Card key={instance.id}>
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleComplete(instance.id)}
                      disabled={completingId === instance.id}
                      className="w-6 h-6 rounded-full border-2 border-slate-300 hover:border-slate-400 hover:bg-slate-50 flex items-center justify-center"
                    >
                      {completingId === instance.id && (
                        <div className="w-3 h-3 rounded-full border-2 border-slate-400 border-t-transparent animate-spin" />
                      )}
                    </button>
                    <div>
                      <p className="font-medium text-slate-900">{instance.task.name}</p>
                      <p className="text-sm text-slate-500">
                        {instance.task.assignedDepartment?.name || instance.task.assignedUser?.name}
                      </p>
                    </div>
                  </div>
                  {isTimedTask(instance.dueDate) && (
                    <Badge variant="outline">{formatDueTime(instance.dueDate)}</Badge>
                  )}
                </CardContent>
              </Card>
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
