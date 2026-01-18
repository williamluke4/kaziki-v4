'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Tag, Trash2, Plus, Pencil, Lock } from 'lucide-react'
import { SetupPopover } from '@/components/ui/setup-popover'

interface LabelType {
  id: string
  name: string
  departmentId: string
}

interface Department {
  id: string
  name: string
  isSystemLocked: boolean
  labels: LabelType[]
  userCount: number
  taskCount: number
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newDeptName, setNewDeptName] = useState('')
  const [error, setError] = useState('')

  // Label management state
  const [labelDialogOpen, setLabelDialogOpen] = useState(false)
  const [selectedDeptForLabels, setSelectedDeptForLabels] = useState<Department | null>(null)
  const [newLabelName, setNewLabelName] = useState('')
  const [isCreatingLabel, setIsCreatingLabel] = useState(false)
  const [labelError, setLabelError] = useState('')

  useEffect(() => {
    fetchDepartments()
  }, [])

  const fetchDepartments = async () => {
    try {
      const response = await fetch('/api/departments')
      const data = await response.json()
      if (data.success) {
        setDepartments(data.data)
      }
    } catch (err) {
      console.error('Failed to fetch departments:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDeptName.trim()) {
      setError('Name is required')
      return
    }

    setIsCreating(true)
    setError('')

    try {
      const response = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDeptName })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create department')
        return
      }

      setDepartments([...departments, { ...data.data, labels: [], userCount: 0, taskCount: 0 }])
      setNewDeptName('')
      setDialogOpen(false)
    } catch {
      setError('Something went wrong')
    } finally {
      setIsCreating(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this department?')) return

    try {
      const response = await fetch(`/api/departments/${id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setDepartments(departments.filter(d => d.id !== id))
      }
    } catch {
      console.error('Failed to delete department')
    }
  }

  const openLabelDialog = (dept: Department) => {
    setSelectedDeptForLabels(dept)
    setLabelDialogOpen(true)
    setNewLabelName('')
    setLabelError('')
  }

  const handleCreateLabel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLabelName.trim() || !selectedDeptForLabels) {
      setLabelError('Label name is required')
      return
    }

    setIsCreatingLabel(true)
    setLabelError('')

    try {
      const response = await fetch('/api/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newLabelName,
          departmentId: selectedDeptForLabels.id
        })
      })

      const data = await response.json()

      if (!data.success) {
        setLabelError(data.error || 'Failed to create label')
        return
      }

      // Update the department's labels in state
      setDepartments(departments.map(d =>
        d.id === selectedDeptForLabels.id
          ? { ...d, labels: [...d.labels, data.data] }
          : d
      ))
      // Also update selectedDeptForLabels
      setSelectedDeptForLabels({
        ...selectedDeptForLabels,
        labels: [...selectedDeptForLabels.labels, data.data]
      })
      setNewLabelName('')
    } catch {
      setLabelError('Something went wrong')
    } finally {
      setIsCreatingLabel(false)
    }
  }

  const handleDeleteLabel = async (labelId: string) => {
    if (!selectedDeptForLabels) return

    try {
      const response = await fetch(`/api/labels/${labelId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        // Update state
        const updatedLabels = selectedDeptForLabels.labels.filter(l => l.id !== labelId)
        setDepartments(departments.map(d =>
          d.id === selectedDeptForLabels.id
            ? { ...d, labels: updatedLabels }
            : d
        ))
        setSelectedDeptForLabels({
          ...selectedDeptForLabels,
          labels: updatedLabels
        })
      }
    } catch {
      console.error('Failed to delete label')
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Departments</h1>
          <p className="text-muted-foreground">Organize your team into departments</p>
        </div>
        <SetupPopover
          id="departments-intro"
          title="Organize Your Team"
          description="Departments help you group team members by role or area. Create departments like 'Kitchen', 'Service', or 'Housekeeping' to organize your staff."
          show={departments.filter(d => !d.isSystemLocked).length === 0}
        >
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline ml-2">Create Department</span>
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create department</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g., Housekeeping"
                  className="mt-1"
                />
              </div>
              {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </SetupPopover>
      </div>

      {departments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No departments yet. Departments are teams or areas of responsibility.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              Create your first department
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Departments ({departments.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {departments.map((dept) => (
                <div key={dept.id}>
                  {/* Department header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{dept.name}</span>
                      {dept.isSystemLocked && (
                        <span title="System department">
                          <Lock className="w-3 h-3 text-muted-foreground" />
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {dept.userCount} member{dept.userCount !== 1 ? 's' : ''} · {dept.taskCount} task{dept.taskCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {!dept.isSystemLocked && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openLabelDialog(dept)}
                          title="Manage labels"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-500 dark:text-red-400 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDelete(dept.id)}
                          title="Delete department"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Labels nested under department */}
                  <div className="pl-4 space-y-2">
                    {dept.labels.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No labels</p>
                    ) : (
                      dept.labels.map(label => (
                        <div key={label.id} className="flex items-center justify-between py-1.5">
                          <div className="flex items-center gap-2">
                            <Tag className="w-3 h-3 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">{label.name}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-400 dark:text-red-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 h-6 w-6 p-0"
                            onClick={() => {
                              setSelectedDeptForLabels(dept)
                              handleDeleteLabel(label.id)
                            }}
                            title="Delete label"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ))
                    )}

                    {/* Quick add label */}
                    <button
                      onClick={() => openLabelDialog(dept)}
                      className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 py-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add label
                    </button>
                  </div>

                  {/* Separator line */}
                  <div className="h-px bg-slate-200 mt-4" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Label Management Dialog */}
        <Dialog open={labelDialogOpen} onOpenChange={setLabelDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Manage Labels - {selectedDeptForLabels?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Existing labels */}
              <div>
                <Label className="text-sm font-medium">Labels</Label>
                {selectedDeptForLabels?.labels.length === 0 ? (
                  <p className="text-sm text-muted-foreground mt-2">No labels yet</p>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedDeptForLabels?.labels.map(label => (
                      <Badge key={label.id} variant="secondary" className="text-sm py-1 px-2">
                        {label.name}
                        <button
                          onClick={() => handleDeleteLabel(label.id)}
                          className="ml-2 text-red-500 dark:text-red-400 hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Add new label */}
              <form onSubmit={handleCreateLabel} className="space-y-3">
                <div>
                  <Label htmlFor="labelName">Add new label</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="labelName"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      placeholder="e.g., Kitchen, Bathroom"
                    />
                    <Button type="submit" disabled={isCreatingLabel}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {labelError && <p className="text-red-500 dark:text-red-400 text-sm">{labelError}</p>}
              </form>

              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setLabelDialogOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        </>
      )}
    </div>
  )
}
