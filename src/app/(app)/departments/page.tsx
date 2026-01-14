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
import { Tag, Trash2, Plus } from 'lucide-react'

interface LabelType {
  id: string
  name: string
  departmentId: string
}

interface Department {
  id: string
  name: string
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
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Departments</h1>
          <p className="text-slate-500">Organize your team into departments</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>Create department</Button>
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
              {error && <p className="text-red-500 text-sm">{error}</p>}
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
      </div>

      {departments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500 mb-4">
              No departments yet. Departments are teams or areas of responsibility.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              Create your first department
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <Card key={dept.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{dept.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-slate-500 space-y-1">
                  <p>{dept.userCount} member{dept.userCount !== 1 ? 's' : ''}</p>
                  <p>{dept.taskCount} task{dept.taskCount !== 1 ? 's' : ''}</p>
                </div>

                {/* Labels display */}
                {dept.labels.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {dept.labels.map(label => (
                      <Badge key={label.id} variant="secondary" className="text-xs">
                        <Tag className="w-3 h-3 mr-1" />
                        {label.name}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openLabelDialog(dept)}
                  >
                    <Tag className="w-4 h-4 mr-1" />
                    Labels
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    onClick={() => handleDelete(dept.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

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
                  <p className="text-sm text-slate-500 mt-2">No labels yet</p>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedDeptForLabels?.labels.map(label => (
                      <Badge key={label.id} variant="secondary" className="text-sm py-1 px-2">
                        {label.name}
                        <button
                          onClick={() => handleDeleteLabel(label.id)}
                          className="ml-2 text-red-500 hover:text-red-700"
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
                {labelError && <p className="text-red-500 text-sm">{labelError}</p>}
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
