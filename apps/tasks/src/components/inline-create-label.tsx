'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'

interface InlineCreateLabelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  departmentId: string
  departmentName: string
  onCreated: (label: { id: string; name: string; departmentId: string }) => void
}

export function InlineCreateLabel({
  open,
  onOpenChange,
  departmentId,
  departmentName,
  onCreated
}: InlineCreateLabelProps) {
  const [name, setName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      setError('Name is required')
      return
    }

    setIsCreating(true)
    setError('')

    try {
      const response = await fetch('/api/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), departmentId })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create label')
        return
      }

      onCreated(data.data)
      setName('')
      onOpenChange(false)
    } catch {
      setError('Something went wrong')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>New Label</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground -mt-2">
          For department: {departmentName}
        </p>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label htmlFor="label-name">Name *</Label>
            <Input
              id="label-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Kitchen"
              className="mt-1"
              autoFocus
            />
          </div>

          {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
