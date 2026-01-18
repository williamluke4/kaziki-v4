'use client'

import { useState, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FrequencyType, RecurrenceConfig } from '@/lib/types'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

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
  isActive: boolean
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
  departments?: { id: string; name: string }[]
}

interface TaskEditModalProps {
  task: Task | null
  departments: Department[]
  routines: Routine[]
  users: User[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (updatedTask: Task) => void
  onDelete: (taskId: string) => void
}

export function TaskEditModal({
  task,
  departments,
  routines,
  users,
  open,
  onOpenChange,
  onSave,
  onDelete
}: TaskEditModalProps) {
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [error, setError] = useState('')

  // Form state
  const [taskName, setTaskName] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [selectedRoutine, setSelectedRoutine] = useState('')
  const [assignedToType, setAssignedToType] = useState<'department' | 'user'>('department')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedUser, setSelectedUser] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const [recurrenceType, setRecurrenceType] = useState<FrequencyType>('once')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [dayOfMonth, setDayOfMonth] = useState(1)
  const [customInterval, setCustomInterval] = useState(1)
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks'>('weeks')
  const [scheduledTimes, setScheduledTimes] = useState<string[]>(['09:00'])

  // Optional field toggles
  const [showLabel, setShowLabel] = useState(false)
  const [showDescription, setShowDescription] = useState(false)
  const [enableTimes, setEnableTimes] = useState(false)

  // Initialize form when task changes
  useEffect(() => {
    if (task) {
      setTaskName(task.name)
      setTaskDescription(task.description || '')
      setSelectedRoutine(task.routine.id)

      // Determine assignment type from task data
      if (task.assignedUser) {
        setAssignedToType('user')
        setSelectedUser(task.assignedUser.id)
        setSelectedDepartment('')
      } else {
        setAssignedToType('department')
        setSelectedDepartment(task.assignedDepartment?.id || '')
        setSelectedUser('')
      }

      setSelectedLabel(task.label?.id || '')
      setRecurrenceType(task.recurrence.type)
      setSelectedDays(task.recurrence.daysOfWeek || [1, 2, 3, 4, 5])
      setDayOfMonth(task.recurrence.dayOfMonth || 1)
      setCustomInterval(task.recurrence.interval || 1)
      setCustomUnit(task.recurrence.unit || 'weeks')
      setScheduledTimes(task.scheduledTimes.length > 0 ? task.scheduledTimes : ['09:00'])

      // Set toggles based on existing data
      setShowLabel(!!task.label)
      setShowDescription(!!task.description)
      setEnableTimes(task.scheduledTimes.length > 0)
      setError('')
    }
  }, [task])

  // Labels filtered by selected department
  const formLabels = useMemo(() => {
    if (!selectedDepartment) return []
    const dept = departments.find(d => d.id === selectedDepartment)
    return dept?.labels || []
  }, [departments, selectedDepartment])

  // Time helpers
  const addTime = () => setScheduledTimes([...scheduledTimes, '09:00'])
  const removeTime = (index: number) => {
    if (scheduledTimes.length > 1) {
      setScheduledTimes(scheduledTimes.filter((_, i) => i !== index))
    }
  }
  const updateTime = (index: number, value: string) => {
    const newTimes = [...scheduledTimes]
    newTimes[index] = value
    setScheduledTimes(newTimes)
  }

  // Day toggle for weekly recurrence
  const toggleDay = (day: number) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    )
  }

  const handleSave = async () => {
    if (!task) return

    if (!taskName.trim()) {
      setError('Task name is required')
      return
    }

    if (!selectedRoutine) {
      setError('Routine is required')
      return
    }

    if (assignedToType === 'department' && !selectedDepartment) {
      setError('Department is required')
      return
    }

    if (assignedToType === 'user' && !selectedUser) {
      setError('Individual is required')
      return
    }

    setIsSaving(true)
    setError('')

    try {
      const recurrence: RecurrenceConfig = { type: recurrenceType }
      if (recurrenceType === 'weekly') {
        recurrence.daysOfWeek = selectedDays
      } else if (recurrenceType === 'monthly') {
        recurrence.dayOfMonth = dayOfMonth
      } else if (recurrenceType === 'custom') {
        recurrence.interval = customInterval
        recurrence.unit = customUnit
      }

      const response = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: taskName.trim(),
          description: showDescription ? taskDescription.trim() || null : null,
          routineId: selectedRoutine,
          assignedToType,
          assignedToDepartmentId: assignedToType === 'department' ? selectedDepartment : null,
          assignedToUserId: assignedToType === 'user' ? selectedUser : null,
          labelId: showLabel && assignedToType === 'department' && selectedLabel ? selectedLabel : null,
          recurrence,
          scheduledTimes: enableTimes ? scheduledTimes : []
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Task updated')
        onSave(data.data)
        onOpenChange(false)
      } else {
        setError(data.error || 'Failed to update task')
      }
    } catch {
      setError('Failed to update task')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!task) return

    setIsDeleting(true)

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Task deleted')
        onDelete(task.id)
        setShowDeleteConfirm(false)
        onOpenChange(false)
      } else {
        setError(data.error || 'Failed to delete task')
      }
    } catch {
      setError('Failed to delete task')
    } finally {
      setIsDeleting(false)
    }
  }

  if (!task) return null

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit task</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Task name */}
            <div>
              <Label htmlFor="edit-name">Task name *</Label>
              <Input
                id="edit-name"
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="e.g., Check generator oil"
                className="mt-1"
              />
            </div>

            {/* Routine */}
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

            {/* Assignment type selector */}
            <div>
              <Label>Assign to *</Label>
              <RadioGroup
                value={assignedToType}
                onValueChange={(v) => {
                  setAssignedToType(v as 'department' | 'user')
                  // Reset selections when switching type
                  if (v === 'user') {
                    setSelectedDepartment('')
                    setSelectedLabel('')
                    setShowLabel(false)
                  } else {
                    setSelectedUser('')
                  }
                }}
                className="flex gap-4 mt-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="department" id="edit-assign-department" />
                  <Label htmlFor="edit-assign-department" className="font-normal cursor-pointer">Department</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="user" id="edit-assign-individual" />
                  <Label htmlFor="edit-assign-individual" className="font-normal cursor-pointer">Individual</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Department selector (shown when department is selected) */}
            {assignedToType === 'department' && (
              <div>
                <Label>Department *</Label>
                <Select
                  value={selectedDepartment}
                  onValueChange={(v) => {
                    setSelectedDepartment(v)
                    setSelectedLabel('')
                  }}
                >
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
            )}

            {/* User selector (shown when individual is selected) */}
            {assignedToType === 'user' && (
              <div>
                <Label>Individual *</Label>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select person" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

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
              <p className="text-sm font-medium text-muted-foreground">Optional:</p>

              {/* Label toggle - only available for department assignments */}
              {assignedToType === 'department' && (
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
                    <div className="mt-2 pl-6">
                      <Select value={selectedLabel} onValueChange={setSelectedLabel}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select label" />
                        </SelectTrigger>
                        <SelectContent>
                          {formLabels.map(l => (
                            <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}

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
                              className="text-slate-400 hover:text-muted-foreground p-1"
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

            {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2 mt-4">
            <Button
              type="button"
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isSaving || isDeleting}
              className="sm:mr-auto"
            >
              Delete
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving || isDeleting}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &quot;{task.name}&quot; and all its scheduled instances.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
    </>
  )
}
