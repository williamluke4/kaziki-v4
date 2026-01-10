'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

interface Task {
  id: string
  name: string
  description: string | null
  isActive: boolean
  recurrence: {
    type: string
    interval: number
    daysOfWeek?: number[]
  }
  routine: { id: string; name: string }
  assignedDepartment: { id: string; name: string } | null
  assignedUser: { id: string; name: string } | null
  label: { id: string; name: string } | null
}

interface Routine {
  id: string
  name: string
}

interface Department {
  id: string
  name: string
}

export default function TasksPage() {
  const searchParams = useSearchParams()
  const routineIdParam = searchParams.get('routineId')

  const [tasks, setTasks] = useState<Task[]>([])
  const [routines, setRoutines] = useState<Routine[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [error, setError] = useState('')

  // New task form
  const [taskName, setTaskName] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [selectedRoutine, setSelectedRoutine] = useState('')
  const [assignedToType] = useState<'department' | 'user'>('department')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [recurrenceType, setRecurrenceType] = useState('daily')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [tasksRes, routinesRes, deptsRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/routines'),
        fetch('/api/departments')
      ])

      const [tasksData, routinesData, deptsData] = await Promise.all([
        tasksRes.json(),
        routinesRes.json(),
        deptsRes.json()
      ])

      if (tasksData.success) setTasks(tasksData.data)
      if (routinesData.success) setRoutines(routinesData.data)
      if (deptsData.success) setDepartments(deptsData.data)
    } catch {
      console.error('Failed to fetch data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!taskName || !selectedRoutine || (assignedToType === 'department' && !selectedDepartment)) {
      setError('Please fill in all required fields')
      return
    }

    setIsCreating(true)
    setError('')

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: taskName,
          description: taskDescription || null,
          routineId: selectedRoutine,
          assignedToType,
          assignedToDepartmentId: assignedToType === 'department' ? selectedDepartment : null,
          recurrence: {
            type: recurrenceType,
            interval: 1,
            daysOfWeek: recurrenceType === 'daily' ? undefined : [1, 2, 3, 4, 5]
          }
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create task')
        return
      }

      setTasks([...tasks, data.data])
      resetForm()
      setDialogOpen(false)
    } catch {
      setError('Something went wrong')
    } finally {
      setIsCreating(false)
    }
  }

  const resetForm = () => {
    setTaskName('')
    setTaskDescription('')
    setSelectedRoutine('')
    setSelectedDepartment('')
    setRecurrenceType('daily')
    setError('')
  }

  const filteredTasks = routineIdParam
    ? tasks.filter(t => t.routine.id === routineIdParam)
    : tasks

  const getRecurrenceLabel = (recurrence: Task['recurrence']) => {
    switch (recurrence.type) {
      case 'daily':
        return recurrence.interval === 1 ? 'Daily' : `Every ${recurrence.interval} days`
      case 'weekly':
        return 'Weekly'
      case 'monthly':
        return 'Monthly'
      default:
        return recurrence.type
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
          <p className="text-slate-500">Manage recurring tasks</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) resetForm()
        }}>
          <DialogTrigger asChild>
            <Button disabled={routines.length === 0 || departments.length === 0}>
              Add task
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add task</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="name">Task name *</Label>
                <Input
                  id="name"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="e.g., Check generator oil"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Optional details"
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Routine *</Label>
                <Select value={selectedRoutine} onValueChange={setSelectedRoutine}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select routine" />
                  </SelectTrigger>
                  <SelectContent>
                    {routines.map(r => (
                      <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Assign to department *</Label>
                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map(d => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Recurrence</Label>
                <Select value={recurrenceType} onValueChange={setRecurrenceType}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {error && <p className="text-red-500 text-sm">{error}</p>}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create task'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {(routines.length === 0 || departments.length === 0) && (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-slate-500 mb-4">
              {routines.length === 0
                ? 'Create a routine first before adding tasks.'
                : 'Create a department first to assign tasks to.'}
            </p>
            <Button asChild>
              {routines.length === 0
                ? <a href="/routines">Create routine</a>
                : <a href="/departments">Create department</a>}
            </Button>
          </CardContent>
        </Card>
      )}

      {routines.length > 0 && departments.length > 0 && filteredTasks.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500 mb-4">
              No tasks yet. Add your first task to get started.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              Add your first task
            </Button>
          </CardContent>
        </Card>
      )}

      {filteredTasks.length > 0 && (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <Card key={task.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium text-slate-900">{task.name}</h3>
                    {task.description && (
                      <p className="text-sm text-slate-500">{task.description}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline">{task.routine.name}</Badge>
                      <Badge variant="secondary">
                        {task.assignedDepartment?.name || task.assignedUser?.name}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        {getRecurrenceLabel(task.recurrence)}
                      </span>
                    </div>
                  </div>
                  <Badge variant={task.isActive ? 'default' : 'secondary'}>
                    {task.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
