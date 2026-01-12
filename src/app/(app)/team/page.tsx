'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
import { UserEditModal } from '@/components/user-edit-modal'
import { Permissions } from '@/lib/types'
import { Pencil } from 'lucide-react'

interface User {
  id: string
  name: string
  email: string | null
  role: 'admin' | 'manager' | 'user'
  permissions?: Permissions
  departments: { id: string; name: string }[]
}

interface Invite {
  id: string
  token: string
  role: 'manager' | 'user'
  expiresAt: string
}

interface Department {
  id: string
  name: string
}

interface CurrentUser {
  id: string
  role: string
  permissions: Permissions
}

export default function TeamPage() {
  const [users, setUsers] = useState<User[]>([])
  const [invites, setInvites] = useState<Invite[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [selectedRole, setSelectedRole] = useState<'manager' | 'user'>('user')
  const [selectedDepts, setSelectedDepts] = useState<string[]>([])
  const [newInviteLink, setNewInviteLink] = useState('')

  // User edit modal state
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [usersRes, invitesRes, deptsRes, meRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/invites'),
        fetch('/api/departments'),
        fetch('/api/auth/me')
      ])

      const [usersData, invitesData, deptsData, meData] = await Promise.all([
        usersRes.json(),
        invitesRes.json(),
        deptsRes.json(),
        meRes.json()
      ])

      if (usersData.success) setUsers(usersData.data)
      if (invitesData.success) setInvites(invitesData.data)
      if (deptsData.success) setDepartments(deptsData.data)
      if (meData.success) setCurrentUser(meData.data)
    } catch (err) {
      console.error('Failed to fetch data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateInvite = async () => {
    setIsCreating(true)

    try {
      const response = await fetch('/api/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          departmentIds: selectedDepts
        })
      })

      const data = await response.json()

      if (data.success) {
        const inviteUrl = `${window.location.origin}/invite/${data.data.token}`
        setNewInviteLink(inviteUrl)
        setInvites([data.data, ...invites])
      }
    } catch (err) {
      console.error('Failed to create invite:', err)
    } finally {
      setIsCreating(false)
    }
  }

  const handleRevokeInvite = async (id: string) => {
    try {
      const response = await fetch(`/api/invites/${id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setInvites(invites.filter(i => i.id !== id))
      }
    } catch (err) {
      console.error('Failed to revoke invite:', err)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setEditModalOpen(true)
  }

  const handleUserSaved = (updatedUser: User) => {
    setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u))
  }

  const handleUserDeleted = (userId: string) => {
    setUsers(users.filter(u => u.id !== userId))
  }

  const canManageUsers = currentUser?.role === 'admin' || currentUser?.permissions?.canManageUsers

  if (isLoading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Team</h1>
          <p className="text-slate-500">Manage team members and invites</p>
        </div>
        {canManageUsers && (
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) {
              setNewInviteLink('')
              setSelectedRole('user')
              setSelectedDepts([])
            }
          }}>
            <DialogTrigger asChild>
              <Button>Invite team member</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create invite link</DialogTitle>
              </DialogHeader>

              {newInviteLink ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">
                    Share this link with your team member:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newInviteLink}
                      readOnly
                      className="flex-1 px-3 py-2 text-sm bg-slate-50 border rounded-md"
                    />
                    <Button onClick={() => copyToClipboard(newInviteLink)}>
                      Copy
                    </Button>
                  </div>
                  <p className="text-xs text-slate-400">
                    Link expires in 7 days
                  </p>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setNewInviteLink('')
                      setDialogOpen(false)
                    }}
                  >
                    Done
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Role</label>
                    <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as 'manager' | 'user')}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">Staff</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {departments.length > 0 && (
                    <div>
                      <label className="text-sm font-medium">Departments (optional)</label>
                      <div className="mt-2 space-y-2">
                        {departments.map(dept => (
                          <label key={dept.id} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selectedDepts.includes(dept.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedDepts([...selectedDepts, dept.id])
                                } else {
                                  setSelectedDepts(selectedDepts.filter(id => id !== dept.id))
                                }
                              }}
                              className="rounded"
                            />
                            <span className="text-sm">{dept.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateInvite} disabled={isCreating}>
                      {isCreating ? 'Creating...' : 'Create invite'}
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Team members */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Team members ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-slate-500">No team members yet.</p>
          ) : (
            <div className="space-y-3">
              {users.map((user) => (
                <div key={user.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-slate-900">{user.name}</p>
                      {user.id === currentUser?.id && (
                        <Badge variant="outline" className="text-xs">You</Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 truncate">
                      {user.departments.length > 0
                        ? user.departments.map(d => d.name).join(', ')
                        : 'No department'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role}
                    </Badge>
                    {canManageUsers && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditUser(user)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending invites */}
      {invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pending invites ({invites.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {invites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <Badge variant="secondary">{invite.role}</Badge>
                    <p className="text-xs text-slate-400 mt-1">
                      Expires {new Date(invite.expiresAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(`${window.location.origin}/invite/${invite.token}`)}
                    >
                      Copy link
                    </Button>
                    {canManageUsers && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500"
                        onClick={() => handleRevokeInvite(invite.id)}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* User Edit Modal */}
      {currentUser && (
        <UserEditModal
          user={editingUser}
          departments={departments}
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          onSave={handleUserSaved}
          onDelete={handleUserDeleted}
          currentUserId={currentUser.id}
        />
      )}
    </div>
  )
}
