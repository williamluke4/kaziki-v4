'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Plus, Lock, Trash2 } from 'lucide-react'
import { SetupPopover } from '@/components/ui/setup-popover'

interface Routine {
  id: string
  name: string
  isActive: boolean
  isSystemLocked: boolean
  taskCount: number
}

export default function RoutinesPage() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newRoutineName, setNewRoutineName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchRoutines()
  }, [])

  const fetchRoutines = async () => {
    try {
      const response = await fetch('/api/routines')
      const data = await response.json()
      if (data.success) {
        setRoutines(data.data)
      }
    } catch (err) {
      console.error('Failed to fetch routines:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newRoutineName.trim()) {
      setError('Name is required')
      return
    }

    setIsCreating(true)
    setError('')

    try {
      const response = await fetch('/api/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newRoutineName })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create routine')
        return
      }

      setRoutines([...routines, { ...data.data, taskCount: 0 }])
      setNewRoutineName('')
      setDialogOpen(false)
    } catch {
      setError('Something went wrong')
    } finally {
      setIsCreating(false)
    }
  }

  const handleToggle = async (routineId: string) => {
    try {
      const response = await fetch(`/api/routines/${routineId}/toggle`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        setRoutines(routines.map(r =>
          r.id === routineId ? { ...r, isActive: data.data.isActive } : r
        ))
      }
    } catch {
      console.error('Failed to toggle routine')
    }
  }

  const handleDelete = async (routineId: string) => {
    if (!confirm('Are you sure you want to delete this routine? All tasks in this routine will also be deleted.')) return

    try {
      const response = await fetch(`/api/routines/${routineId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setRoutines(routines.filter(r => r.id !== routineId))
      } else {
        alert(data.error || 'Failed to delete routine')
      }
    } catch {
      console.error('Failed to delete routine')
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Routines</h1>
          <p className="text-muted-foreground">Manage your task routines</p>
        </div>
        <SetupPopover
          id="routines-intro"
          title="Schedule Recurring Tasks"
          description="Routines are groups of recurring tasks. The 'Core' routine handles daily essentials. Create additional routines for different operational needs like 'Guest Arrivals' or 'Weekly Deep Clean'."
          show={routines.filter(r => !r.isSystemLocked).length === 0}
        >
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline ml-2">Create Routine</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
            <DialogHeader>
              <DialogTitle>Create routine</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={newRoutineName}
                  onChange={(e) => setNewRoutineName(e.target.value)}
                  placeholder="e.g., Guest Routine"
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

      {routines.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No routines yet. Routines are groups of tasks that you can switch on and off.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              Create your first routine
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {routines.map((routine) => (
            <Card key={routine.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg">{routine.name}</CardTitle>
                    {routine.isSystemLocked && (
                      <span title="System routine">
                        <Lock className="w-3 h-3 text-muted-foreground" />
                      </span>
                    )}
                  </div>
                  <Switch
                    checked={routine.isActive}
                    onCheckedChange={() => handleToggle(routine.id)}
                    aria-label={`Toggle ${routine.name}`}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  {routine.taskCount} task{routine.taskCount !== 1 ? 's' : ''}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/tasks?routineId=${routine.id}`}>
                      View tasks
                    </Link>
                  </Button>
                  {!routine.isSystemLocked && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 dark:text-red-400 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleDelete(routine.id)}
                      title="Delete routine"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
