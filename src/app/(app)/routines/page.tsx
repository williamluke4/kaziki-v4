'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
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

interface Routine {
  id: string
  name: string
  isActive: boolean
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

  if (isLoading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Routines</h1>
          <p className="text-slate-500">Manage your task routines</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>Create routine</Button>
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

      {routines.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500 mb-4">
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
                  <CardTitle className="text-lg">{routine.name}</CardTitle>
                  <Badge variant={routine.isActive ? 'default' : 'secondary'}>
                    {routine.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-500 mb-4">
                  {routine.taskCount} task{routine.taskCount !== 1 ? 's' : ''}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant={routine.isActive ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => handleToggle(routine.id)}
                  >
                    {routine.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/tasks?routineId=${routine.id}`}>
                      View tasks
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
