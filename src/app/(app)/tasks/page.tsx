'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { FrequencyType, RecurrenceConfig } from '@/lib/types'
import { InlineCreateRoutine } from '@/components/inline-create-routine'
import { InlineCreateDepartment } from '@/components/inline-create-department'
import { InlineCreateLabel } from '@/components/inline-create-label'
import { Users, Building2, Clock, ChevronDown, X } from 'lucide-react'

interface Task {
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
}

interface LabelType {
  id: string
  name: string
  departmentId?: string
}

interface Department {
  id: string
  name: string
  labels: LabelType[]
}

interface User {
  id: string
  name: string
}

export default function TasksPage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const [tasks, setTasks] = useState<Task[]>([])
  const [routines, setRoutines] = useState<Routine[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [error, setError] = useState('')

  // Filter state - read from URL params
  const [routineFilter, setRoutineFilter] = useState(searchParams.get('routine') || '')
  const [departmentFilter, setDepartmentFilter] = useState(searchParams.get('department') || '')
  const [labelFilter, setLabelFilter] = useState(searchParams.get('label') || '')
  const [userFilter, setUserFilter] = useState(searchParams.get('user') || '')

  // Inline create dialogs
  const [createRoutineOpen, setCreateRoutineOpen] = useState(false)
  const [createDepartmentOpen, setCreateDepartmentOpen] = useState(false)
  const [createLabelOpen, setCreateLabelOpen] = useState(false)

  // New task form
  const [taskName, setTaskName] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [selectedRoutine, setSelectedRoutine] = useState('')
  const [assignedToType] = useState<'department' | 'user'>('department')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const [recurrenceType, setRecurrenceType] = useState<FrequencyType>('once')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [dayOfMonth, setDayOfMonth] = useState(1)
  const [customInterval, setCustomInterval] = useState(1)
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks'>('weeks')
  const [enableTimes, setEnableTimes] = useState(false)
  const [scheduledTimes, setScheduledTimes] = useState<string[]>(['09:00'])

  // Optional field toggles
  const [showLabel, setShowLabel] = useState(false)
  const [showDescription, setShowDescription] = useState(false)

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams()
    if (routineFilter) params.set('routine', routineFilter)
    if (departmentFilter) params.set('department', departmentFilter)
    if (labelFilter) params.set('label', labelFilter)
    if (userFilter) params.set('user', userFilter)

    const newUrl = params.toString() ? `?${params.toString()}` : '/tasks'
    router.replace(newUrl, { scroll: false })
  }, [routineFilter, departmentFilter, labelFilter, userFilter, router])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [tasksRes, routinesRes, deptsRes, usersRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/routines'),
        fetch('/api/departments'),
        fetch('/api/users')
      ])

      const [tasksData, routinesData, deptsData, usersData] = await Promise.all([
        tasksRes.json(),
        routinesRes.json(),
        deptsRes.json(),
        usersRes.json()
      ])

      if (tasksData.success) setTasks(tasksData.data)
      if (routinesData.success) setRoutines(routinesData.data)
      if (deptsData.success) setDepartments(deptsData.data)
      if (usersData.success) setUsers(usersData.data)
    } catch {
      console.error('Failed to fetch data')
    } finally {
      setIsLoading(false)
    }
  }

  // Get labels for selected department (for filtering and for form)
  const availableLabels = useMemo(() => {
    if (departmentFilter) {
      const dept = departments.find(d => d.id === departmentFilter)
      return dept?.labels || []
    }
    // All labels from all departments
    return departments.flatMap(d => d.labels.map(l => ({ ...l, departmentId: d.id })))
  }, [departments, departmentFilter])

  // Get labels for form (based on selected department in form)
  const formLabels = useMemo(() => {
    if (selectedDepartment) {
      const dept = departments.find(d => d.id === selectedDepartment)
      return dept?.labels || []
    }
    return []
  }, [departments, selectedDepartment])

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (routineFilter && task.routine.id !== routineFilter) return false
      if (departmentFilter && task.assignedDepartment?.id !== departmentFilter) return false
      if (labelFilter && task.label?.id !== labelFilter) return false
      if (userFilter && task.assignedUser?.id !== userFilter) return false
      return true
    })
  }, [tasks, routineFilter, departmentFilter, labelFilter, userFilter])

  // Group tasks by label (only when single department selected)
  const groupedTasks = useMemo(() => {
    if (!departmentFilter) {
      return { ungrouped: filteredTasks }
    }

    const groups: Record<string, Task[]> = {}
    const noLabel: Task[] = []

    filteredTasks.forEach(task => {
      if (task.label) {
        if (!groups[task.label.name]) {
          groups[task.label.name] = []
        }
        groups[task.label.name].push(task)
      } else {
        noLabel.push(task)
      }
    })

    return { ...groups, '(No label)': noLabel }
  }, [filteredTasks, departmentFilter])

  const hasFilters = routineFilter || departmentFilter || labelFilter || userFilter

  const clearFilters = () => {
    setRoutineFilter('')
    setDepartmentFilter('')
    setLabelFilter('')
    setUserFilter('')
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!taskName || !selectedRoutine || (assignedToType === 'department' && !selectedDepartment)) {
      setError('Please fill in all required fields')
      return
    }

    setIsCreating(true)
    setError('')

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
          description: showDescription ? taskDescription || null : null,
          routineId: selectedRoutine,
          assignedToType,
          assignedToDepartmentId: assignedToType === 'department' ? selectedDepartment : null,
          labelId: showLabel ? selectedLabel || null : null,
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
    setSelectedLabel('')
    setRecurrenceType('once')
    setSelectedDays([1, 2, 3, 4, 5])
    setDayOfMonth(1)
    setCustomInterval(1)
    setCustomUnit('weeks')
    setEnableTimes(false)
    setScheduledTimes(['09:00'])
    setShowLabel(false)
    setShowDescription(false)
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

  const getRecurrenceLabel = (recurrence: RecurrenceConfig) => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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
        return days ? `Weekly` : 'Weekly'
      case 'monthly':
        return `Monthly`
      case 'custom':
        const interval = recurrence.interval || 1
        const unit = recurrence.unit || 'days'
        const unitLabel = interval === 1 ? unit.slice(0, -1) : unit
        return `${interval} ${unitLabel}`
      default:
        return 'Unknown'
    }
  }

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':')
    const h = parseInt(hours)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 || 12
    return `${h12}:${minutes} ${ampm}`
  }

  // Handle new item creation from inline dialogs
  const handleRoutineCreated = (routine: { id: string; name: string }) => {
    setRoutines([...routines, routine])
    setSelectedRoutine(routine.id)
  }

  const handleDepartmentCreated = (department: Department) => {
    setDepartments([...departments, department])
    setSelectedDepartment(department.id)
    setSelectedLabel('') // Reset label since new dept has no labels
  }

  const handleLabelCreated = (label: { id: string; name: string; departmentId: string }) => {
    setDepartments(departments.map(d =>
      d.id === label.departmentId
        ? { ...d, labels: [...d.labels, label] }
        : d
    ))
    setSelectedLabel(label.id)
  }

  if (isLoading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  const renderTaskCard = (task: Task) => (
    <Card key={task.id}>
      <CardContent className="py-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-medium text-slate-900">{task.name}</h3>
            {task.description && (
              <p className="text-sm text-slate-500 mt-0.5">{task.description}</p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {/* Assignment indicator */}
              <span className="inline-flex items-center gap-1 text-sm text-slate-600">
                {task.assignedDepartment ? (
                  <Building2 className="w-3.5 h-3.5" />
                ) : (
                  <Users className="w-3.5 h-3.5" />
                )}
                {task.assignedDepartment?.name || task.assignedUser?.name}
              </span>

              {/* Recurrence badge */}
              <Badge variant="outline" className="text-xs">
                {getRecurrenceLabel(task.recurrence)}
              </Badge>

              {/* Time badge */}
              {task.scheduledTimes && task.scheduledTimes.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  <Clock className="w-3 h-3 mr-1" />
                  {task.scheduledTimes.length === 1
                    ? formatTime(task.scheduledTimes[0])
                    : `${task.scheduledTimes.length} times`
                  }
                </Badge>
              )}

              {/* Label badge */}
              {task.label && (
                <Badge variant="secondary" className="text-xs">
                  {task.label.name}
                </Badge>
              )}
            </div>
          </div>
          <Badge variant={task.isActive ? 'default' : 'secondary'} className="ml-2 shrink-0">
            {task.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )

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
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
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

              {/* Routine with inline create */}
              <div>
                <Label>Routine *</Label>
                <div className="flex gap-2 mt-1">
                  <Select value={selectedRoutine} onValueChange={setSelectedRoutine}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select routine" />
                    </SelectTrigger>
                    <SelectContent>
                      {routines.map(r => (
                        <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setCreateRoutineOpen(true)}
                    title="Create new routine"
                  >
                    +
                  </Button>
                </div>
              </div>

              {/* Department with inline create */}
              <div>
                <Label>Assign to department *</Label>
                <div className="flex gap-2 mt-1">
                  <Select
                    value={selectedDepartment}
                    onValueChange={(v) => {
                      setSelectedDepartment(v)
                      setSelectedLabel('') // Reset label when department changes
                    }}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map(d => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setCreateDepartmentOpen(true)}
                    title="Create new department"
                  >
                    +
                  </Button>
                </div>
              </div>

              {/* Recurrence */}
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
                      <label key={day} className="flex items-center gap-1.5 cursor-pointer">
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

              {/* Optional fields section */}
              <div className="space-y-3 pt-2 border-t">
                <p className="text-sm font-medium text-slate-600">Optional:</p>

                {/* Label toggle */}
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={showLabel}
                      onCheckedChange={(checked) => setShowLabel(checked === true)}
                      disabled={!selectedDepartment}
                    />
                    <span className="text-sm">Add label</span>
                  </label>
                  {showLabel && selectedDepartment && (
                    <div className="flex gap-2 mt-2 pl-6">
                      <Select value={selectedLabel} onValueChange={setSelectedLabel}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select label" />
                        </SelectTrigger>
                        <SelectContent>
                          {formLabels.map(l => (
                            <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setCreateLabelOpen(true)}
                        title="Create new label"
                      >
                        +
                      </Button>
                    </div>
                  )}
                </div>

                {/* Time toggle */}
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={enableTimes}
                      onCheckedChange={(checked) => setEnableTimes(checked === true)}
                    />
                    <span className="text-sm">Add time of day</span>
                  </label>
                  {enableTimes && (
                    <div className="space-y-2 pl-6 mt-2">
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
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={addTime}>
                        + Add time
                      </Button>
                    </div>
                  )}
                </div>

                {/* Description toggle */}
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={showDescription}
                      onCheckedChange={(checked) => setShowDescription(checked === true)}
                    />
                    <span className="text-sm">Add description</span>
                  </label>
                  {showDescription && (
                    <Input
                      value={taskDescription}
                      onChange={(e) => setTaskDescription(e.target.value)}
                      placeholder="Optional details"
                      className="mt-2 ml-6"
                    />
                  )}
                </div>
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

      {/* Filter chips bar */}
      <div className="flex flex-wrap gap-2 items-center">
        {/* Routine filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant={routineFilter ? 'default' : 'outline'}
              size="sm"
              className="gap-1"
            >
              {routineFilter
                ? routines.find(r => r.id === routineFilter)?.name || 'Routine'
                : 'All Routines'
              }
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setRoutineFilter('')}>
              All Routines
            </DropdownMenuItem>
            {routines.map(r => (
              <DropdownMenuItem key={r.id} onClick={() => setRoutineFilter(r.id)}>
                {r.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Department filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant={departmentFilter ? 'default' : 'outline'}
              size="sm"
              className="gap-1"
            >
              {departmentFilter
                ? departments.find(d => d.id === departmentFilter)?.name || 'Department'
                : 'All Departments'
              }
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => {
              setDepartmentFilter('')
              setLabelFilter('') // Reset label when clearing department
            }}>
              All Departments
            </DropdownMenuItem>
            {departments.map(d => (
              <DropdownMenuItem key={d.id} onClick={() => {
                setDepartmentFilter(d.id)
                setLabelFilter('') // Reset label when changing department
              }}>
                {d.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Label filter (only show if department selected or labels exist) */}
        {availableLabels.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant={labelFilter ? 'default' : 'outline'}
                size="sm"
                className="gap-1"
              >
                {labelFilter
                  ? availableLabels.find(l => l.id === labelFilter)?.name || 'Label'
                  : 'All Labels'
                }
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setLabelFilter('')}>
                All Labels
              </DropdownMenuItem>
              {availableLabels.map(l => (
                <DropdownMenuItem key={l.id} onClick={() => setLabelFilter(l.id)}>
                  {l.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* User filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant={userFilter ? 'default' : 'outline'}
              size="sm"
              className="gap-1"
            >
              {userFilter
                ? users.find(u => u.id === userFilter)?.name || 'User'
                : 'All Users'
              }
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setUserFilter('')}>
              All Users
            </DropdownMenuItem>
            {users.map(u => (
              <DropdownMenuItem key={u.id} onClick={() => setUserFilter(u.id)}>
                {u.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Clear filters */}
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-slate-500 hover:text-slate-700 underline"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Empty states */}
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
              {hasFilters
                ? 'No tasks match your filters.'
                : 'No tasks yet. Add your first task to get started.'
              }
            </p>
            {hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
            ) : (
              <Button onClick={() => setDialogOpen(true)}>Add your first task</Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Task list - grouped or flat */}
      {filteredTasks.length > 0 && (
        <div className="space-y-4">
          {departmentFilter ? (
            // Grouped by label
            Object.entries(groupedTasks).map(([labelName, labelTasks]) => {
              if (labelTasks.length === 0) return null
              return (
                <div key={labelName}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-slate-500">{labelName}</span>
                    <div className="flex-1 h-px bg-slate-200" />
                  </div>
                  <div className="space-y-3">
                    {labelTasks.map(renderTaskCard)}
                  </div>
                </div>
              )
            })
          ) : (
            // Flat list
            <div className="space-y-3">
              {filteredTasks.map(renderTaskCard)}
            </div>
          )}
        </div>
      )}

      {/* Inline create dialogs */}
      <InlineCreateRoutine
        open={createRoutineOpen}
        onOpenChange={setCreateRoutineOpen}
        onCreated={handleRoutineCreated}
      />
      <InlineCreateDepartment
        open={createDepartmentOpen}
        onOpenChange={setCreateDepartmentOpen}
        onCreated={handleDepartmentCreated}
      />
      {selectedDepartment && (
        <InlineCreateLabel
          open={createLabelOpen}
          onOpenChange={setCreateLabelOpen}
          departmentId={selectedDepartment}
          departmentName={departments.find(d => d.id === selectedDepartment)?.name || ''}
          onCreated={handleLabelCreated}
        />
      )}
    </div>
  )
}
