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
import { toast } from 'sonner'

interface User {
  id: string
  name: string
  departments?: { id: string; name: string }[]
}

interface InlineCreateUserProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (user: User) => void
}

export function InlineCreateUser({ open, onOpenChange, onCreated }: InlineCreateUserProps) {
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
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          role: 'user'
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create team member')
        return
      }

      // Show invite link info with option to copy intro message
      if (data.data.inviteToken) {
        const inviteUrl = `${window.location.origin}/invite/${data.data.inviteToken}`
        const introText = `Hi ${name.trim()}!

You've been added to our team on Kaziki Tasks - a simple app we use to keep track of daily tasks and routines.

Click the link below to set up your account:
${inviteUrl}

You'll just need to create a PIN to log in. Once you're set up, you'll be able to see and complete tasks assigned to you.`

        toast.success(
          `Team member created! Copy the invite to share with them.`,
          {
            duration: 15000,
            action: {
              label: 'Copy Invite',
              onClick: () => {
                navigator.clipboard.writeText(introText)
                toast.success('Invite message copied to clipboard')
              }
            }
          }
        )
      }

      onCreated({
        id: data.data.id,
        name: data.data.name,
        departments: data.data.departments || []
      })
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
          <DialogTitle>New Team Member</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label htmlFor="user-name">Name *</Label>
            <Input
              id="user-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., John Smith"
              className="mt-1"
              autoFocus
            />
            <p className="text-xs text-muted-foreground mt-1">
              An invite link will be generated for them to set up their account.
            </p>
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
