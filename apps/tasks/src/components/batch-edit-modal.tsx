'use client'

import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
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
import { FrequencyType, RecurrenceConfig } from '@/lib/types'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface LabelType {
  id: string
  name: string
}

interface Department {
  id: string
  name: string
  labels: LabelType[]
}

interface Routine {
  id: string
  name: string
}

interface BatchEditModalProps {
  selectedTaskIds: string[]
  departments: Department[]
  routines: Routine[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: () => void
}

const KEEP_CURRENT = '__KEEP_CURRENT__'
const CLEAR_VALUE = '__CLEAR__'

export function BatchEditModal({
  selectedTaskIds,
  departments,
  routines,
  open,
  onOpenChange,
  onApply
}: BatchEditModalProps) {
  const [isApplying, setIsApplying] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [error, setError] = useState('')

  // Field change toggles
  const [changeRoutine, setChangeRoutine] = useState(false)
  const [changeDepartment, setChangeDepartment] = useState(false)
  const [changeLabel, setChangeLabel] = useState(false)
  const [changeRecurrence, setChangeRecurrence] = useState(false)
  const [changeTime, setChangeTime] = useState(false)

  // Field values
  const [selectedRoutine, setSelectedRoutine] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const [recurrenceType, setRecurrenceType] = useState<FrequencyType>('daily')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [dayOfMonth, setDayOfMonth] = useState(1)
  const [customInterval, setCustomInterval] = useState(1)
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks'>('weeks')
  const [scheduledTime, setScheduledTime] = useState('09:00')
  const [clearTime, setClearTime] = useState(false)

  // Labels filtered by selected department
  const availableLabels = useMemo(() => {
    if (!selectedDepartment) return []
    const dept = departments.find(d => d.id === selectedDepartment)
    return dept?.labels || []
  }, [departments, selectedDepartment])

  // Day toggle for weekly recurrence
  const toggleDay = (day: number) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    )
  }

  // Reset form when modal opens
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setChangeRoutine(false)
      setChangeDepartment(false)
      setChangeLabel(false)
      setChangeRecurrence(false)
      setChangeTime(false)
      setSelectedRoutine('')
      setSelectedDepartment('')
      setSelectedLabel('')
      setRecurrenceType('daily')
      setSelectedDays([1, 2, 3, 4, 5])
      setDayOfMonth(1)
      setCustomInterval(1)
      setCustomUnit('weeks')
      setScheduledTime('09:00')
      setClearTime(false)
      setError('')
    }
    onOpenChange(newOpen)
  }

  // Check if any changes are selected
  const hasChanges = changeRoutine || changeDepartment || changeLabel || changeRecurrence || changeTime

  // Build the updates object
  const buildUpdates = () => {
    const updates: Record<string, unknown> = {}

    if (changeRoutine && selectedRoutine) {
      updates.routineId = selectedRoutine
    }

    if (changeDepartment && selectedDepartment) {
      updates.assignedToDepartmentId = selectedDepartment
    }

    if (changeLabel) {
      updates.labelId = selectedLabel || null
    }

    if (changeRecurrence) {
      const recurrence: RecurrenceConfig = { type: recurrenceType }
      if (recurrenceType === 'weekly') {
        recurrence.daysOfWeek = selectedDays
      } else if (recurrenceType === 'monthly') {
        recurrence.dayOfMonth = dayOfMonth
      } else if (recurrenceType === 'custom') {
        recurrence.interval = customInterval
        recurrence.unit = customUnit
      }
      updates.recurrence = recurrence
    }

    if (changeTime) {
      updates.scheduledTimes = clearTime ? [] : [scheduledTime]
    }

    return updates
  }

  // Handle apply
  const handleApply = async () => {
    if (!hasChanges) {
      setError('Please select at least one field to change')
      return
    }

    if (changeRoutine && !selectedRoutine) {
      setError('Please select a routine')
      return
    }

    if (changeDepartment && !selectedDepartment) {
      setError('Please select a department')
      return
    }

    setShowConfirm(true)
  }

  // Handle batch delete
  const handleDelete = () => {
    setShowDeleteConfirm(true)
  }

  // Confirm and delete tasks
  const handleConfirmDelete = async () => {
    setIsDeleting(true)
    setError('')

    try {
      const response = await fetch('/api/tasks/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskIds: selectedTaskIds })
      })

      const data = await response.json()

      if (data.success) {
        toast.success(`Deleted ${data.data.deleted} tasks`)
        setShowDeleteConfirm(false)
        onOpenChange(false)
        onApply()
      } else {
        setError(data.error || 'Failed to delete tasks')
        setShowDeleteConfirm(false)
      }
    } catch {
      setError('Failed to delete tasks')
      setShowDeleteConfirm(false)
    } finally {
      setIsDeleting(false)
    }
  }

  // Confirm and apply changes
  const handleConfirmApply = async () => {
    setIsApplying(true)
    setError('')

    try {
      const updates = buildUpdates()

      const response = await fetch('/api/tasks/batch-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskIds: selectedTaskIds,
          updates
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success(`Updated ${data.data.updated} tasks`)
        setShowConfirm(false)
        onOpenChange(false)
        onApply()
      } else {
        setError(data.error || 'Failed to update tasks')
        setShowConfirm(false)
      }
    } catch {
      setError('Failed to update tasks')
      setShowConfirm(false)
    } finally {
      setIsApplying(false)
    }
  }

  // Get summary of changes for confirmation
  const getChangesSummary = () => {
    const changes: string[] = []

    if (changeRoutine && selectedRoutine) {
      const routine = routines.find(r => r.id === selectedRoutine)
      changes.push(`Routine → ${routine?.name || 'Unknown'}`)
    }

    if (changeDepartment && selectedDepartment) {
      const dept = departments.find(d => d.id === selectedDepartment)
      changes.push(`Department → ${dept?.name || 'Unknown'}`)
    }

    if (changeLabel) {
      if (selectedLabel) {
        const label = availableLabels.find(l => l.id === selectedLabel)
        changes.push(`Label → ${label?.name || 'Unknown'}`)
      } else {
        changes.push('Label → (Clear)')
      }
    }

    if (changeRecurrence) {
      const typeNames: Record<FrequencyType, string> = {
        once: 'One-time',
        daily: 'Daily',
        weekly: 'Weekly',
        monthly: 'Monthly',
        custom: 'Custom'
      }
      changes.push(`Recurrence → ${typeNames[recurrenceType]}`)
    }

    if (changeTime) {
      if (clearTime) {
        changes.push('Time → (Clear)')
      } else {
        changes.push(`Time → ${scheduledTime}`)
      }
    }

    return changes
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit {selectedTaskIds.length} tasks</DialogTitle>
            <DialogDescription>
              Select which fields to change. Unselected fields will keep their current values.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Routine */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={changeRoutine}
                  onCheckedChange={(checked) => setChangeRoutine(checked === true)}
                />
                <span className="text-sm font-medium">Change routine</span>
              </label>
              {changeRoutine && (
                <Select value={selectedRoutine} onValueChange={setSelectedRoutine}>
                  <SelectTrigger className="ml-6">
                    <SelectValue placeholder="Select routine" />
                  </SelectTrigger>
                  <SelectContent>
                    {routines.map(r => (
                      <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Department */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={changeDepartment}
                  onCheckedChange={(checked) => {
                    setChangeDepartment(checked === true)
                    if (!checked) {
                      setSelectedDepartment('')
                      setChangeLabel(false)
                      setSelectedLabel('')
                    }
                  }}
                />
                <span className="text-sm font-medium">Change department</span>
              </label>
              {changeDepartment && (
                <Select value={selectedDepartment} onValueChange={(v) => {
                  setSelectedDepartment(v)
                  setSelectedLabel('')
                }}>
                  <SelectTrigger className="ml-6">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map(d => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Label */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={changeLabel}
                  onCheckedChange={(checked) => setChangeLabel(checked === true)}
                  disabled={!changeDepartment || !selectedDepartment}
                />
                <span className={`text-sm font-medium ${(!changeDepartment || !selectedDepartment) ? 'text-slate-400' : ''}`}>
                  Change label
                  {(!changeDepartment || !selectedDepartment) && (
                    <span className="text-xs text-slate-400 ml-2">(select department first)</span>
                  )}
                </span>
              </label>
              {changeLabel && selectedDepartment && (
                <Select value={selectedLabel} onValueChange={setSelectedLabel}>
                  <SelectTrigger className="ml-6">
                    <SelectValue placeholder="Select label (or leave empty to clear)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">
                      <span className="text-muted-foreground">(Clear label)</span>
                    </SelectItem>
                    {availableLabels.map(l => (
                      <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Recurrence */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={changeRecurrence}
                  onCheckedChange={(checked) => setChangeRecurrence(checked === true)}
                />
                <span className="text-sm font-medium">Change recurrence</span>
              </label>
              {changeRecurrence && (
                <div className="ml-6 space-y-3">
                  <Select value={recurrenceType} onValueChange={(v) => setRecurrenceType(v as FrequencyType)}>
                    <SelectTrigger>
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

                  {/* Days of week for weekly */}
                  {recurrenceType === 'weekly' && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Days</Label>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                          <label key={day} className="flex items-center gap-1.5 cursor-pointer">
                            <Checkbox
                              checked={selectedDays.includes(index)}
                              onCheckedChange={() => toggleDay(index)}
                            />
                            <span className="text-xs">{day}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Day of month for monthly */}
                  {recurrenceType === 'monthly' && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Day of month</Label>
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

                  {/* Custom interval */}
                  {recurrenceType === 'custom' && (
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Label className="text-xs text-muted-foreground">Every</Label>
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
                </div>
              )}
            </div>

            {/* Time */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={changeTime}
                  onCheckedChange={(checked) => setChangeTime(checked === true)}
                />
                <span className="text-sm font-medium">Change time</span>
              </label>
              {changeTime && (
                <div className="ml-6 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-32"
                      disabled={clearTime}
                    />
                    <label className="flex items-center gap-1.5 cursor-pointer text-sm text-muted-foreground">
                      <Checkbox
                        checked={clearTime}
                        onCheckedChange={(checked) => setClearTime(checked === true)}
                      />
                      Clear time
                    </label>
                  </div>
                </div>
              )}
            </div>

            {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}
          </div>

          <DialogFooter className="mt-4 flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              className="sm:mr-auto"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete {selectedTaskIds.length} Tasks
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleApply} disabled={!hasChanges || isApplying}>
              {isApplying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Applying...
                </>
              ) : (
                'Apply Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm batch edit</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <p className="mb-3">
                  Apply the following changes to {selectedTaskIds.length} tasks?
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {getChangesSummary().map((change, i) => (
                    <li key={i}>{change}</li>
                  ))}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isApplying}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmApply} disabled={isApplying}>
              {isApplying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Applying...
                </>
              ) : (
                'Apply'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedTaskIds.length} tasks?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the selected tasks and all their scheduled instances.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Tasks'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
