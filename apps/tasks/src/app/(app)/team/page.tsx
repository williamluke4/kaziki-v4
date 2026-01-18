'use client'

import { useState, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { UserEditModal } from '@/components/user-edit-modal'
import { Permissions } from '@/lib/types'
import { Pencil, Link2, Plus, User2, Shield, Users } from 'lucide-react'
import { toast } from 'sonner'
import { SetupPopover } from '@/components/ui/setup-popover'

interface User {
  id: string
  name: string
  email: string | null
  role: 'admin' | 'manager' | 'user'
  permissions?: Permissions
  departments: { id: string; name: string }[]
  isPending?: boolean
  inviteToken?: string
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
  const [newMemberName, setNewMemberName] = useState('')
  const [selectedRole, setSelectedRole] = useState<'admin' | 'manager' | 'user'>('user')
  const [selectedDepts, setSelectedDepts] = useState<string[]>([])
  const [newInviteLink, setNewInviteLink] = useState('')
  const [createError, setCreateError] = useState('')

  // Filtering state
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [roleFilter, setRoleFilter] = useState<string>('all')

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
      if (meData.success) setCurrentUser(meData.data.user)
    } catch (err) {
      console.error('Failed to fetch data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateMember = async () => {
    if (!newMemberName.trim()) {
      setCreateError('Name is required')
      return
    }

    setIsCreating(true)
    setCreateError('')

    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newMemberName.trim(),
          role: selectedRole,
          departmentIds: selectedDepts
        })
      })

      const data = await response.json()

      if (data.success) {
        const inviteUrl = `${window.location.origin}/invite/${data.data.inviteToken}`
        setNewInviteLink(inviteUrl)
        // Add the new pending user to the list
        setUsers([...users, data.data])
        toast.success(`${data.data.name} added to team`)
      } else {
        setCreateError(data.error || 'Failed to create team member')
      }
    } catch (err) {
      console.error('Failed to create team member:', err)
      setCreateError('Something went wrong')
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

  const getInviteIntroText = (name: string, inviteUrl: string) => {
    return `Hi ${name}!

You've been added to our team on Kaziki Tasks - a simple app we use to keep track of daily tasks and routines.

Click the link below to set up your account:
${inviteUrl}

You'll just need to create a PIN to log in. Once you're set up, you'll be able to see and complete tasks assigned to you.`
  }

  const copyInviteLink = (user: User) => {
    if (user.inviteToken) {
      const inviteUrl = `${window.location.origin}/invite/${user.inviteToken}`
      copyToClipboard(inviteUrl)
      toast.success(`Invite link for ${user.name} copied!`)
    }
  }

  const copyInviteWithIntro = (name: string, inviteToken: string) => {
    const inviteUrl = `${window.location.origin}/invite/${inviteToken}`
    const introText = getInviteIntroText(name, inviteUrl)
    copyToClipboard(introText)
    toast.success(`Invite message for ${name} copied!`)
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

  // Filter and sort users
  const filteredUsers = useMemo(() => {
    let result = [...users]

    // Filter by department
    if (departmentFilter !== 'all') {
      result = result.filter(user =>
        user.departments.some(dept => dept.id === departmentFilter)
      )
    }

    // Filter by role
    if (roleFilter !== 'all') {
      result = result.filter(user => user.role === roleFilter)
    }

    // Sort alphabetically
    return result.sort((a, b) => a.name.localeCompare(b.name))
  }, [users, departmentFilter, roleFilter])

  // Get role icon and colors
  const getRoleInfo = (role: string) => {
    switch (role) {
      case 'admin':
        return { icon: Shield, color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400', label: 'Admin' }
      case 'manager':
        return { icon: Users, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400', label: 'Manager' }
      default:
        return { icon: User2, color: 'bg-muted text-foreground', label: 'Staff' }
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Team</h1>
          <p className="text-muted-foreground">Manage team members and invites</p>
        </div>
        {canManageUsers && (
          <SetupPopover
            id="team-intro"
            title="Build Your Team"
            description="Add team members here. They'll receive an invite link to set up their account and start receiving task assignments."
            show={users.length <= 1}
          >
            <Dialog open={dialogOpen} onOpenChange={(open) => {
              setDialogOpen(open)
              if (!open) {
                setNewInviteLink('')
                setNewMemberName('')
                setSelectedRole('user')
                setSelectedDepts([])
                setCreateError('')
              }
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline ml-2">Add Team Member</span>
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Team Member</DialogTitle>
              </DialogHeader>

              {newInviteLink ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Share this with <span className="font-medium">{newMemberName}</span>:
                  </p>
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={newInviteLink}
                      readOnly
                      className="w-full px-3 py-2 text-sm bg-slate-50 border rounded-md"
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          copyToClipboard(newInviteLink)
                          toast.success('Link copied!')
                        }}
                      >
                        Copy link only
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={() => {
                          // Extract token from the invite URL
                          const token = newInviteLink.split('/invite/')[1]
                          copyInviteWithIntro(newMemberName, token)
                        }}
                      >
                        Copy with intro message
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">
                    Link expires in 7 days. They&apos;ll just need to set their PIN.
                  </p>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setNewInviteLink('')
                      setNewMemberName('')
                      setDialogOpen(false)
                    }}
                  >
                    Done
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="member-name">Name</Label>
                    <Input
                      id="member-name"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="e.g., John"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label>Role</Label>
                    <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as 'admin' | 'manager' | 'user')}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">Staff</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {departments.length > 0 && (
                    <div>
                      <Label>Departments (optional)</Label>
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

                  {createError && <p className="text-red-500 text-sm">{createError}</p>}

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateMember} disabled={isCreating}>
                      {isCreating ? 'Adding...' : 'Add Member'}
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
          </SetupPopover>
        )}
      </div>

      {/* Filters */}
      {users.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map(dept => (
                <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="user">Staff</SelectItem>
            </SelectContent>
          </Select>

          {(departmentFilter !== 'all' || roleFilter !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDepartmentFilter('all')
                setRoleFilter('all')
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}

      {/* Team members grid */}
      {users.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No team members yet.</p>
          </CardContent>
        </Card>
      ) : filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No team members match your filters.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((user) => {
            const roleInfo = getRoleInfo(user.role)
            const RoleIcon = roleInfo.icon

            return (
              <Card key={user.id} className="relative overflow-hidden hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${roleInfo.color}`}>
                        <RoleIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-slate-900">{user.name}</p>
                          {user.id === currentUser?.id && (
                            <Badge variant="outline" className="text-xs">You</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="secondary" className="text-xs">
                            {roleInfo.label}
                          </Badge>
                          {user.isPending && (
                            <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">
                              Pending
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {canManageUsers && (
                      <div className="flex items-center gap-1">
                        {user.isPending && user.inviteToken && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Copy invite link"
                              >
                                <Link2 className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => copyInviteLink(user)}>
                                Copy link only
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => copyInviteWithIntro(user.name, user.inviteToken!)}>
                                Copy with intro message
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEditUser(user)}
                          title="Edit user"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Department badges */}
                  {user.departments.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t">
                      {user.departments.map(dept => (
                        <Badge key={dept.id} variant="outline" className="text-xs text-muted-foreground font-normal">
                          {dept.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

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
                      onClick={() => {
                        copyToClipboard(`${window.location.origin}/invite/${invite.token}`)
                        toast.success('Link copied!')
                      }}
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
