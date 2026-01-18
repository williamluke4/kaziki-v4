'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { FrequencyType, RecurrenceConfig, Permissions } from '@/lib/types'
import { InlineCreateRoutine } from '@/components/inline-create-routine'
import { InlineCreateDepartment } from '@/components/inline-create-department'
import { InlineCreateLabel } from '@/components/inline-create-label'
import { InlineCreateUser } from '@/components/inline-create-user'
import { TaskCard } from '@/components/task-card'
import { TaskEditModal } from '@/components/task-edit-modal'
import { BatchEditModal } from '@/components/batch-edit-modal'
import { DepartmentHeader, LabelHeader, TimeHeader } from '@/components/section-header'
import { groupTasksByDepartmentAndLabel, TaskWithGroupingInfo } from '@/lib/task-grouping'
import { Switch } from '@/components/ui/switch'
import { Clock, ChevronDown, X, Check, Eye, Loader2, Plus, ToggleLeft, ListChecks, MoreVertical } from 'lucide-react'
import { format, isToday } from 'date-fns'
import { toast } from 'sonner'

interface TaskInstance {
  id: string
  dueDate: string
  status: string
  completedAt?: string | null
  completedByUser?: { id: string; name: string } | null
}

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
  nextInstance: TaskInstance | null
  lastCompletedInstance: TaskInstance | null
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

interface CurrentUser {
  id: string
  name: string
  role: string
  permissions?: Record<string, boolean>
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
  const [routineFilter, setRoutineFilter] = useState(searchParams?.get('routine') || '')
  const [departmentFilter, setDepartmentFilter] = useState(searchParams?.get('department') || '')
  const [labelFilter, setLabelFilter] = useState(searchParams?.get('label') || '')
  const [userFilter, setUserFilter] = useState(searchParams?.get('user') || '')

  // Inline create dialogs
  const [createRoutineOpen, setCreateRoutineOpen] = useState(false)
  const [createDepartmentOpen, setCreateDepartmentOpen] = useState(false)
  const [createLabelOpen, setCreateLabelOpen] = useState(false)
  const [createUserOpen, setCreateUserOpen] = useState(false)

  // Toggle routines dialog
  const [toggleRoutinesOpen, setToggleRoutinesOpen] = useState(false)

  // Active routines filter
  const [showActiveRoutinesOnly, setShowActiveRoutinesOnly] = useState(false)

  // Impersonation state
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [viewingAsUserId, setViewingAsUserId] = useState<string>('')
  const viewingAsUser = users.find(u => u.id === viewingAsUserId)

  // Task completion loading state
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null)

  // New task form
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
  const [enableTimes, setEnableTimes] = useState(false)
  const [scheduledTimes, setScheduledTimes] = useState<string[]>(['09:00'])

  // Optional field toggles
  const [showLabel, setShowLabel] = useState(false)
  const [showDescription, setShowDescription] = useState(false)

  // Batch edit state
  const [batchEditMode, setBatchEditMode] = useState(false)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const [batchEditModalOpen, setBatchEditModalOpen] = useState(false)

  // Single task edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  // Delete confirmation state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Permission check
  const canManageTasks = currentUser?.role === 'admin' ||
    (currentUser?.permissions as unknown as Permissions)?.canManageTasks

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
      const [tasksRes, routinesRes, deptsRes, usersRes, meRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/routines'),
        fetch('/api/departments'),
        fetch('/api/users'),
        fetch('/api/auth/me')
      ])

      const [tasksData, routinesData, deptsData, usersData, meData] = await Promise.all([
        tasksRes.json(),
        routinesRes.json(),
        deptsRes.json(),
        usersRes.json(),
        meRes.json()
      ])

      if (tasksData.success) setTasks(tasksData.data)
      if (routinesData.success) setRoutines(routinesData.data)
      if (deptsData.success) setDepartments(deptsData.data)
      if (usersData.success) setUsers(usersData.data)
      if (meData.success) setCurrentUser(meData.data.user)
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
      // Impersonation filter - only show tasks the impersonated user can see
      if (viewingAsUserId && viewingAsUser) {
        const userDeptIds = viewingAsUser.departments?.map(d => d.id) || []
        const taskDeptId = task.assignedDepartment?.id
        const taskUserId = task.assignedUser?.id
        // Show if assigned to user directly OR to one of their departments
        if (taskUserId !== viewingAsUserId && (!taskDeptId || !userDeptIds.includes(taskDeptId))) {
          return false
        }
        // When impersonating, always show only active routines
        const routine = routines.find(r => r.id === task.routine.id)
        if (!routine?.isActive) return false
      }

      // Active routines filter (when not impersonating)
      if (!viewingAsUserId && showActiveRoutinesOnly) {
        const routine = routines.find(r => r.id === task.routine.id)
        if (!routine?.isActive) return false
      }

      if (routineFilter && task.routine.id !== routineFilter) return false
      if (departmentFilter && task.assignedDepartment?.id !== departmentFilter) return false
      if (labelFilter && task.label?.id !== labelFilter) return false

      // User filter - show tasks assigned directly to user OR to their departments
      if (userFilter) {
        const filterUser = users.find(u => u.id === userFilter)
        const userDeptIds = filterUser?.departments?.map(d => d.id) || []
        const taskDeptId = task.assignedDepartment?.id
        const taskUserId = task.assignedUser?.id
        // Show if assigned to user directly OR to one of their departments
        if (taskUserId !== userFilter && (!taskDeptId || !userDeptIds.includes(taskDeptId))) {
          return false
        }
      }

      return true
    })
  }, [tasks, routines, users, routineFilter, departmentFilter, labelFilter, userFilter, viewingAsUserId, viewingAsUser, showActiveRoutinesOnly])

  // Group tasks by department, then by label within each department
  const groupedByDepartment = useMemo(() => {
    const groups: Record<string, { name: string; tasks: Task[] }> = {}

    filteredTasks.forEach(task => {
      let deptId: string
      let deptName: string

      if (task.assignedDepartment) {
        // Task is assigned to a department directly
        deptId = task.assignedDepartment.id
        deptName = task.assignedDepartment.name
      } else if (task.assignedUser) {
        // Task is assigned to a user - look up their department
        const assignedUser = users.find(u => u.id === task.assignedUser?.id)
        const userDept = assignedUser?.departments?.[0] // Get first department

        if (userDept) {
          deptId = userDept.id
          deptName = userDept.name
        } else {
          // User has no department - group as "Unassigned"
          deptId = 'unassigned'
          deptName = 'Unassigned'
        }
      } else {
        deptId = 'unassigned'
        deptName = 'Unassigned'
      }

      if (!groups[deptId]) {
        groups[deptId] = { name: deptName, tasks: [] }
      }
      groups[deptId].tasks.push(task)
    })

    return groups
  }, [filteredTasks, users])

  // Get ordered department IDs (sorted alphabetically by name)
  const orderedDepartmentIds = useMemo(() => {
    return Object.entries(groupedByDepartment)
      .sort((a, b) => a[1].name.localeCompare(b[1].name))
      .map(([id]) => id)
  }, [groupedByDepartment])

  // Group tasks by label within a department (for when department filter is active)
  const groupedByLabel = useMemo(() => {
    if (!departmentFilter) return null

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

  // Unified grouping using utility: Department → Label → Time
  const unifiedGroupedTasks = useMemo(() => {
    const tasksWithGroupingInfo = filteredTasks.map(task => ({
      ...task,
      id: task.id,
      name: task.name,
      description: task.description,
      scheduledTimes: task.scheduledTimes,
      assignedDepartment: task.assignedDepartment,
      assignedUser: task.assignedUser,
      label: task.label
    }))
    return groupTasksByDepartmentAndLabel(tasksWithGroupingInfo as (Task & TaskWithGroupingInfo)[])
  }, [filteredTasks])

  // Toggle task selection for batch edit
  const toggleTaskSelection = (taskId: string) => {
    setSelectedTaskIds(prev =>
      prev.includes(taskId)
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    )
  }

  // Handle edit task
  const handleEditTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId)
    if (task) {
      setEditingTask(task)
      setEditModalOpen(true)
    }
  }

  // Handle task save from edit modal
  const handleTaskSave = (updatedTask: {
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
  }) => {
    // Merge updated fields with existing task data
    setTasks(prev => prev.map(t => {
      if (t.id !== updatedTask.id) return t
      return {
        ...t,
        name: updatedTask.name,
        description: updatedTask.description,
        isActive: updatedTask.isActive,
        recurrence: updatedTask.recurrence,
        scheduledTimes: updatedTask.scheduledTimes,
        routine: updatedTask.routine,
        assignedDepartment: updatedTask.assignedDepartment,
        assignedUser: updatedTask.assignedUser,
        label: updatedTask.label
      }
    }))
    setEditingTask(null)
  }

  // Handle delete request (from three-dots menu)
  const handleDeleteRequest = (taskId: string) => {
    setDeletingTaskId(taskId)
    setDeleteConfirmOpen(true)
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
        setTasks(prev => prev.filter(t => t.id !== deletingTaskId))
        toast.success('Task deleted')
        setDeleteConfirmOpen(false)
        setDeletingTaskId(null)
        setEditModalOpen(false)
      } else {
        toast.error(data.error || 'Failed to delete task')
      }
    } catch {
      toast.error('Failed to delete task')
    } finally {
      setIsDeleting(false)
    }
  }

  // Handle batch edit apply
  const handleBatchEditApply = () => {
    // Refresh tasks list
    fetchData()
    setBatchEditMode(false)
    setSelectedTaskIds([])
  }

  const hasFilters = routineFilter || departmentFilter || labelFilter || userFilter || showActiveRoutinesOnly

  const clearFilters = () => {
    setRoutineFilter('')
    setDepartmentFilter('')
    setLabelFilter('')
    setUserFilter('')
    setShowActiveRoutinesOnly(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!taskName || !selectedRoutine) {
      setError('Please fill in all required fields')
      return
    }

    if (assignedToType === 'department' && !selectedDepartment) {
      setError('Please select a department')
      return
    }

    if (assignedToType === 'user' && !selectedUser) {
      setError('Please select an individual')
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
          assignedToUserId: assignedToType === 'user' ? selectedUser : null,
          labelId: showLabel && assignedToType === 'department' ? selectedLabel || null : null,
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
    setAssignedToType('department')
    setSelectedDepartment('')
    setSelectedUser('')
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

    // Helper for ordinal numbers
    const ordinal = (n: number): string => {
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
        const dayOfMonth = recurrence.dayOfMonth || 1
        return `Monthly on ${ordinal(dayOfMonth)}`
      case 'custom':
        const interval = recurrence.interval || 1
        const unit = recurrence.unit || 'days'
        const unitLabel = interval === 1 ? unit.slice(0, -1) : unit
        return `Every ${interval} ${unitLabel}`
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

  const formatCompletionTime = (dateString: string) => {
    const date = new Date(dateString)
    if (isToday(date)) {
      return format(date, 'h:mm a')
    }
    return format(date, 'MMM d, h:mm a')
  }

  // Check if task was completed today (to show grayed out state)
  const wasCompletedToday = (task: Task) => {
    if (!task.lastCompletedInstance?.completedAt) return false
    return isToday(new Date(task.lastCompletedInstance.completedAt))
  }

  // Handle new item creation from inline dialogs
  const handleRoutineCreated = (routine: { id: string; name: string }) => {
    setRoutines([...routines, { ...routine, isActive: true }])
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

  const handleUserCreated = (user: User) => {
    setUsers([...users, user])
    setSelectedUser(user.id)
  }

  const handleCompleteTask = async (task: Task) => {
    if (!task.nextInstance) return

    const instanceId = task.nextInstance.id
    const taskName = task.name

    setCompletingTaskId(task.id)

    try {
      const response = await fetch(`/api/instances/${instanceId}/complete`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        // Refetch to get the new next instance
        const tasksRes = await fetch('/api/tasks')
        const tasksData = await tasksRes.json()
        if (tasksData.success) setTasks(tasksData.data)

        toast.success(`Completed: ${taskName}`, {
          duration: 5000,
          action: {
            label: 'Undo',
            onClick: async () => {
              // Undo not implemented for now - would need uncomplete API
              toast.info('Undo not available')
            }
          }
        })
      } else {
        toast.error(data.error || 'Failed to complete task')
      }
    } catch {
      toast.error('Failed to complete task')
    } finally {
      setCompletingTaskId(null)
    }
  }

  const handleToggleRoutine = async (routineId: string) => {
    try {
      const response = await fetch(`/api/routines/${routineId}/toggle`, {
        method: 'POST'
      })
      const data = await response.json()
      if (data.success) {
        setRoutines(routines.map(r =>
          r.id === routineId ? { ...r, isActive: data.data.isActive } : r
        ))
        toast.success(`Routine ${data.data.isActive ? 'activated' : 'deactivated'}`)
      }
    } catch {
      toast.error('Failed to toggle routine')
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>
  }

  const renderTaskCard = (task: Task) => {
    const completedToday = wasCompletedToday(task)
    const lastCompleted = task.lastCompletedInstance

    return (
      <TaskCard
        key={task.id}
        name={task.name}
        assignee={task.assignedDepartment?.name || task.assignedUser?.name}
        description={task.description || undefined}
        recurrence={getRecurrenceLabel(task.recurrence)}
        label={task.label?.name}
        dueTime={
          task.scheduledTimes && task.scheduledTimes.length > 0
            ? task.scheduledTimes.length === 1
              ? formatTime(task.scheduledTimes[0])
              : `${task.scheduledTimes.length} times`
            : undefined
        }
        isCompleted={completedToday}
        completedBy={lastCompleted?.completedByUser?.name}
        completedAt={lastCompleted?.completedAt ? formatCompletionTime(lastCompleted.completedAt) : undefined}
        isCompleting={completingTaskId === task.id}
        onComplete={() => handleCompleteTask(task)}
        taskId={task.id}
        canEdit={canManageTasks && !viewingAsUserId}
        onEdit={handleEditTask}
        onDelete={handleDeleteRequest}
        selectionMode={batchEditMode && !viewingAsUserId}
        isSelected={selectedTaskIds.includes(task.id)}
        onSelectionChange={() => toggleTaskSelection(task.id)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Manage Tasks</h1>
          <p className="text-muted-foreground">Create and manage recurring tasks</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Add Task button - hide when impersonating, always show text */}
          {!viewingAsUserId && (
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) resetForm()
          }}>
            <DialogTrigger asChild>
              <Button size="sm" disabled={routines.length === 0 || departments.length === 0}>
                <Plus className="h-4 w-4 mr-2" />
                Add Task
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
                    <RadioGroupItem value="department" id="assign-department" />
                    <Label htmlFor="assign-department" className="font-normal cursor-pointer">Department</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="user" id="assign-individual" />
                    <Label htmlFor="assign-individual" className="font-normal cursor-pointer">Individual</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Department selector (shown when department is selected) */}
              {assignedToType === 'department' && (
                <div>
                  <Label>Department *</Label>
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
              )}

              {/* User selector (shown when individual is selected) */}
              {assignedToType === 'user' && (
                <div>
                  <Label>Individual *</Label>
                  <div className="flex gap-2 mt-1">
                    <Select value={selectedUser} onValueChange={setSelectedUser}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select person" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setCreateUserOpen(true)}
                      title="Create new team member"
                    >
                      +
                    </Button>
                  </div>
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
                                className="text-muted-foreground hover:text-muted-foreground p-1"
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
          )}

          {/* Desktop: Individual buttons */}
          {currentUser?.role === 'admin' && users.length > 1 && !viewingAsUserId && (
            <div className="hidden sm:block">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4 mr-2" />
                    Impersonate
                    <ChevronDown className="w-4 h-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {users
                    .filter(u => u.id !== currentUser.id)
                    .map(u => (
                      <DropdownMenuItem
                        key={u.id}
                        onClick={() => setViewingAsUserId(u.id)}
                      >
                        {u.name}
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          {canManageTasks && filteredTasks.length > 0 && !viewingAsUserId && (
            <div className="hidden sm:block">
              <Button
                variant={batchEditMode ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setBatchEditMode(!batchEditMode)
                  if (batchEditMode) setSelectedTaskIds([])
                }}
              >
                <ListChecks className="h-4 w-4 mr-2" />
                {batchEditMode ? 'Cancel' : 'Batch Edit'}
              </Button>
            </div>
          )}

          {!viewingAsUserId && (
            <div className="hidden sm:block">
              <Button variant="outline" size="sm" onClick={() => setToggleRoutinesOpen(true)}>
                <ToggleLeft className="h-4 w-4 mr-2" />
                Toggle Routines
              </Button>
            </div>
          )}

          {/* Mobile: More menu with all controls */}
          {!viewingAsUserId && (
            <div className="sm:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {canManageTasks && filteredTasks.length > 0 && (
                    <DropdownMenuItem
                      onClick={() => {
                        setBatchEditMode(!batchEditMode)
                        if (batchEditMode) setSelectedTaskIds([])
                      }}
                    >
                      <ListChecks className="w-4 h-4 mr-2" />
                      {batchEditMode ? 'Cancel Batch Edit' : 'Batch Edit'}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => setToggleRoutinesOpen(true)}>
                    <ToggleLeft className="w-4 h-4 mr-2" />
                    Toggle Routines
                  </DropdownMenuItem>
                  {currentUser?.role === 'admin' && users.length > 1 && (
                    <>
                      <div className="h-px bg-border my-1" />
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Impersonate</div>
                      {users
                        .filter(u => u.id !== currentUser.id)
                        .map(u => (
                          <DropdownMenuItem
                            key={u.id}
                            onClick={() => setViewingAsUserId(u.id)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            {u.name}
                          </DropdownMenuItem>
                        ))}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>

      {/* Impersonation banner - shown when viewing as another user */}
      {viewingAsUser && (
        <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-200">
            <Eye className="w-4 h-4 shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
              <span className="text-sm font-medium">Viewing as {viewingAsUser.name}</span>
              <span className="text-xs text-amber-600 dark:text-amber-400">(active routines only)</span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewingAsUserId('')}
            className="text-amber-700 dark:text-amber-200 hover:text-amber-900 dark:hover:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-800 shrink-0"
          >
            Exit
          </Button>
        </div>
      )}

      {/* Filter chips bar - hide when impersonating */}
      {!viewingAsUserId && (
      <div className="flex flex-wrap gap-2 items-center">
        {/* Routine filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant={routineFilter || showActiveRoutinesOnly ? 'default' : 'outline'}
              size="sm"
              className="gap-1"
            >
              {routineFilter
                ? routines.find(r => r.id === routineFilter)?.name || 'Routine'
                : showActiveRoutinesOnly
                ? 'Active Routines'
                : 'All Routines'
              }
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => {
              setRoutineFilter('')
              setShowActiveRoutinesOnly(false)
            }}>
              All Routines
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              setRoutineFilter('')
              setShowActiveRoutinesOnly(true)
            }}>
              Active Routines Only
            </DropdownMenuItem>
            <div className="h-px bg-border my-1" />
            {routines.map(r => (
              <DropdownMenuItem key={r.id} onClick={() => {
                setRoutineFilter(r.id)
                setShowActiveRoutinesOnly(false)
              }}>
                <span className="flex items-center gap-2">
                  {r.name}
                  {!r.isActive && <span className="text-xs text-muted-foreground">(inactive)</span>}
                </span>
              </DropdownMenuItem>
            ))}
            <div className="h-px bg-border my-1" />
            <DropdownMenuItem onClick={() => router.push('/routines')}>
              <Plus className="w-4 h-4 mr-2" />
              Manage routines
            </DropdownMenuItem>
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
            <div className="h-px bg-border my-1" />
            <DropdownMenuItem onClick={() => router.push('/departments')}>
              <Plus className="w-4 h-4 mr-2" />
              Manage departments
            </DropdownMenuItem>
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
              <div className="h-px bg-border my-1" />
              <DropdownMenuItem onClick={() => router.push('/departments')}>
                <Plus className="w-4 h-4 mr-2" />
                Manage labels
              </DropdownMenuItem>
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
            <div className="h-px bg-border my-1" />
            <DropdownMenuItem onClick={() => router.push('/team')}>
              <Plus className="w-4 h-4 mr-2" />
              Manage team
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Clear filters */}
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-muted-foreground hover:text-foreground underline"
          >
            Clear all
          </button>
        )}
      </div>
      )}

      {/* Empty states */}
      {(routines.length === 0 || departments.length === 0) && (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground mb-4">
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
            {viewingAsUserId ? (
              <>
                <p className="text-muted-foreground mb-2">
                  No tasks visible for {viewingAsUser?.name}.
                </p>
                <p className="text-muted-foreground text-sm">
                  If you&apos;re expecting to see tasks here, the routine they belong to may not be active.
                </p>
              </>
            ) : (
              <>
                <p className="text-muted-foreground mb-4">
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
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Task list - grouped by department → label → time */}
      {filteredTasks.length > 0 && (
        <div className="space-y-2">
          {unifiedGroupedTasks.map((deptGroup) => (
            <div key={deptGroup.departmentId || 'unassigned'}>
              <DepartmentHeader name={deptGroup.departmentName || 'Unassigned'} />
              {deptGroup.labelGroups.map((labelGroup) => (
                <div key={labelGroup.labelId || 'no-label'}>
                  {labelGroup.labelName && (
                    <LabelHeader name={labelGroup.labelName} />
                  )}
                  {!labelGroup.labelName && deptGroup.labelGroups.length > 1 && (
                    <LabelHeader name="(No label)" />
                  )}
                  {labelGroup.timeGroups.map((timeGroup) => (
                    <div key={timeGroup.time || 'anytime'}>
                      {/* Only show time header if there are multiple time groups or if there's a specific time */}
                      {(labelGroup.timeGroups.length > 1 || timeGroup.time !== null) && (
                        <TimeHeader time={timeGroup.formattedTime} />
                      )}
                      <div className="space-y-3">
                        {timeGroup.tasks.map((task) => renderTaskCard(task as Task))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Batch edit floating action bar */}
      {batchEditMode && selectedTaskIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-card border rounded-lg shadow-lg p-4 flex items-center gap-4 z-50">
          <span className="text-sm font-medium">{selectedTaskIds.length} selected</span>
          <Button onClick={() => setBatchEditModalOpen(true)}>
            Edit Selected
          </Button>
          <Button variant="ghost" onClick={() => setSelectedTaskIds([])}>
            Clear
          </Button>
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
      <InlineCreateUser
        open={createUserOpen}
        onOpenChange={setCreateUserOpen}
        onCreated={handleUserCreated}
      />

      {/* Toggle Routines Dialog */}
      <Dialog open={toggleRoutinesOpen} onOpenChange={setToggleRoutinesOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Toggle Routines</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Turn routines on or off. Tasks from inactive routines won&apos;t appear on the dashboard.
            </p>
            {routines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No routines yet.</p>
            ) : (
              <div className="space-y-3">
                {routines.map(routine => (
                  <div key={routine.id} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{routine.name}</span>
                    <Switch
                      checked={routine.isActive}
                      onCheckedChange={() => handleToggleRoutine(routine.id)}
                    />
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setToggleRoutinesOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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

      {/* Batch Edit Modal */}
      <BatchEditModal
        selectedTaskIds={selectedTaskIds}
        departments={departments}
        routines={routines}
        open={batchEditModalOpen}
        onOpenChange={setBatchEditModalOpen}
        onApply={handleBatchEditApply}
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
    </div>
  )
}
