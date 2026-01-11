'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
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
import { FrequencyType, RecurrenceConfig } from '@/lib/types'

interface Task {
  id: string
  name: string
  description: string | null
  isActive: boolean
  recurrence: RecurrenceConfig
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
  const [recurrenceType, setRecurrenceType] = useState<FrequencyType>('once')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]) // Mon-Fri default
  const [dayOfMonth, setDayOfMonth] = useState(1)
  const [customInterval, setCustomInterval] = useState(1)
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks'>('weeks')
  const [enableTimes, setEnableTimes] = useState(false)
  const [scheduledTimes, setScheduledTimes] = useState<string[]>(['09:00'])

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

    // Build recurrence object based on type
    const buildRecurrence = (): RecurrenceConfig => {
      switch (recurrenceType) {
        case 'once':
          return { type: 'once' }
        case 'daily':
          return { type: 'daily' }
        case 'weekly':
          return { type: 'weekly', daysOfWeek: selectedDays }
        case 'monthly':
          return { type: 'monthly', dayOfMonth }
        case 'custom':
          return { type: 'custom', interval: customInterval, unit: customUnit }
        default:
          return { type: 'once' }
      }
    }

    // Validate weekly has at least one day selected
    if (recurrenceType === 'weekly' && selectedDays.length === 0) {
      setError('Please select at least one day for weekly recurrence')
      setIsCreating(false)
      return
    }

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
          recurrence: buildRecurrence(),
          scheduledTimes: enableTimes ? scheduledTimes : []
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
    setRecurrenceType('once')
    setSelectedDays([1, 2, 3, 4, 5])
    setDayOfMonth(1)
    setCustomInterval(1)
    setCustomUnit('weeks')
    setEnableTimes(false)
    setScheduledTimes(['09:00'])
    setError('')
  }

  const toggleDay = (day: number) => {
    setSelectedDays(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day].sort((a, b) => a - b)
    )
  }

  const addTime = () => {
    setScheduledTimes(prev => [...prev, '09:00'])
  }

  const removeTime = (index: number) => {
    setScheduledTimes(prev => prev.filter((_, i) => i !== index))
  }

  const updateTime = (index: number, value: string) => {
    setScheduledTimes(prev => prev.map((t, i) => i === index ? value : t))
  }

  const filteredTasks = routineIdParam
    ? tasks.filter(t => t.routine.id === routineIdParam)
    : tasks

  const getRecurrenceLabel = (recurrence: RecurrenceConfig) => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const ordinal = (n: number) => {
      const s = ['th', 'st', 'nd', 'rd']
      const v = n % 100
      return n + (s[(v - 20) % 10] || s[v] || s[0])
    }

    switch (recurrence.type) {
      case 'once':
        return 'One-time'
      case 'daily':
        return 'Daily'
      case 'weekly':
        const days = (recurrence.daysOfWeek || [])
          .sort((a, b) => a - b)
          .map(d => dayNames[d])
          .join(', ')
        return days ? `Weekly: ${days}` : 'Weekly'
      case 'monthly':
        return `Monthly on ${ordinal(recurrence.dayOfMonth || 1)}`
      case 'custom':
        const interval = recurrence.interval || 1
        const unit = recurrence.unit || 'days'
        const unitLabel = interval === 1 ? unit.slice(0, -1) : unit
        return `Every ${interval} ${unitLabel}`
      default:
        return 'Unknown'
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
                <Select value={recurrenceType} onValueChange={(v) => setRecurrenceType(v as FrequencyType)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="once">One-time</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Days of week for weekly recurrence */}
              {recurrenceType === 'weekly' && (
                <div>
                  <Label>Days</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                      <label
                        key={day}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        <Checkbox
                          checked={selectedDays.includes(index)}
                          onCheckedChange={() => toggleDay(index)}
                        />
                        <span className="text-sm">{day}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Day of month for monthly recurrence */}
              {recurrenceType === 'monthly' && (
                <div>
                  <Label>Day of month</Label>
                  <Select value={dayOfMonth.toString()} onValueChange={(v) => setDayOfMonth(parseInt(v))}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                        <SelectItem key={day} value={day.toString()}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Interval for custom recurrence */}
              {recurrenceType === 'custom' && (
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Label>Every</Label>
                    <Input
                      type="number"
                      min={1}
                      value={customInterval}
                      onChange={(e) => setCustomInterval(parseInt(e.target.value) || 1)}
                      className="mt-1"
                    />
                  </div>
                  <div className="flex-1">
                    <Select value={customUnit} onValueChange={(v) => setCustomUnit(v as 'days' | 'weeks')}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="days">days</SelectItem>
                        <SelectItem value="weeks">weeks</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Scheduled times */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={enableTimes}
                    onCheckedChange={(checked) => setEnableTimes(checked === true)}
                  />
                  <span className="text-sm font-medium">Add scheduled times</span>
                </label>
              </div>

              {enableTimes && (
                <div className="space-y-2 pl-6">
                  <Label>Times</Label>
                  <div className="flex flex-wrap gap-2">
                    {scheduledTimes.map((time, index) => (
                      <div key={index} className="flex items-center gap-1">
                        <Input
                          type="time"
                          value={time}
                          onChange={(e) => updateTime(index, e.target.value)}
                          className="w-28"
                        />
                        {scheduledTimes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTime(index)}
                            className="text-slate-400 hover:text-slate-600 p-1"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addTime}
                  >
                    + Add time
                  </Button>
                </div>
              )}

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
