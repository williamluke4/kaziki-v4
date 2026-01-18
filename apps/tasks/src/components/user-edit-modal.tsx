'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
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
import { Permissions } from '@/lib/types'
import {
  roleDefaultPermissions,
  permissionLabels,
  permissionDescriptions,
  getDefaultPermissions
} from '@/lib/role-permissions'
import { RotateCcw, Trash2 } from 'lucide-react'

interface Department {
  id: string
  name: string
}

interface User {
  id: string
  name: string
  email: string | null
  role: 'admin' | 'manager' | 'user'
  permissions?: Permissions
  departments: { id: string; name: string }[]
}

interface UserEditModalProps {
  user: User | null
  departments: Department[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (user: User) => void
  onDelete?: (userId: string) => void
  currentUserId: string
}

export function UserEditModal({
  user,
  departments,
  open,
  onOpenChange,
  onSave,
  onDelete,
  currentUserId
}: UserEditModalProps) {
  const [name, setName] = useState('')
  const [role, setRole] = useState<'admin' | 'manager' | 'user'>('user')
  const [selectedDepts, setSelectedDepts] = useState<string[]>([])
  const [permissions, setPermissions] = useState<Permissions>(getDefaultPermissions('user'))
  const [isSaving, setIsSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Reset form when user changes
  useEffect(() => {
    if (user) {
      setName(user.name)
      setRole(user.role)
      setSelectedDepts(user.departments.map(d => d.id))
      setPermissions(user.permissions || getDefaultPermissions(user.role))
    }
  }, [user])

  const handleRoleChange = (newRole: 'admin' | 'manager' | 'user') => {
    setRole(newRole)
    // Ask if they want to reset permissions to new role defaults
    setPermissions(getDefaultPermissions(newRole))
  }

  const handlePermissionChange = (key: keyof Permissions, checked: boolean) => {
    setPermissions(prev => ({
      ...prev,
      [key]: checked
    }))
  }

  const handleResetToDefaults = () => {
    setPermissions(getDefaultPermissions(role))
  }

  const isDefaultPermissions = () => {
    const defaults = getDefaultPermissions(role)
    return Object.keys(defaults).every(
      key => permissions[key as keyof Permissions] === defaults[key as keyof Permissions]
    )
  }

  const handleSave = async () => {
    if (!user) return
    setIsSaving(true)

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          role,
          departmentIds: selectedDepts,
          permissions
        })
      })

      const data = await response.json()

      if (data.success) {
        onSave(data.data)
        onOpenChange(false)
      }
    } catch (err) {
      console.error('Failed to save user:', err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!user || !onDelete) return
    setIsDeleting(true)

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        onDelete(user.id)
        setShowDeleteConfirm(false)
        onOpenChange(false)
      }
    } catch (err) {
      console.error('Failed to delete user:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  const isOwnProfile = user?.id === currentUserId
  const canChangeRole = !isOwnProfile || user?.role !== 'admin'
  const canDelete = !isOwnProfile && onDelete

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit team member</DialogTitle>
            <DialogDescription>
              Update {user?.name}&apos;s profile and permissions
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Team member name"
              />
            </div>

            {/* Role */}
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={role}
                onValueChange={(v) => handleRoleChange(v as 'admin' | 'manager' | 'user')}
                disabled={!canChangeRole}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="user">Staff</SelectItem>
                </SelectContent>
              </Select>
              {!canChangeRole && (
                <p className="text-xs text-muted-foreground">You cannot change your own admin role</p>
              )}
            </div>

            {/* Departments */}
            {departments.length > 0 && (
              <div className="space-y-2">
                <Label>Departments</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto p-2 border rounded-md">
                  {departments.map(dept => (
                    <label key={dept.id} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={selectedDepts.includes(dept.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedDepts([...selectedDepts, dept.id])
                          } else {
                            setSelectedDepts(selectedDepts.filter(id => id !== dept.id))
                          }
                        }}
                      />
                      <span className="text-sm">{dept.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Permissions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Permissions</Label>
                {!isDefaultPermissions() && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleResetToDefaults}
                  >
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Reset to {role} defaults
                  </Button>
                )}
              </div>

              {/* Role defaults indicator */}
              <div className="text-xs text-muted-foreground flex items-center gap-2">
                <span>Role defaults:</span>
                <Badge variant="outline" className="text-xs font-normal">
                  {role === 'admin' ? 'All permissions' :
                   role === 'manager' ? 'Task & routine management' :
                   'View only'}
                </Badge>
              </div>

              <div className="space-y-2 p-3 border rounded-md bg-background">
                {(Object.keys(permissionLabels) as Array<keyof Permissions>).map(key => {
                  const isDefault = roleDefaultPermissions[role][key]
                  const isEnabled = permissions[key]
                  const hasChanged = isEnabled !== isDefault

                  return (
                    <label
                      key={key}
                      className="flex items-start gap-2 cursor-pointer group"
                      title={permissionDescriptions[key]}
                    >
                      <Checkbox
                        checked={isEnabled}
                        onCheckedChange={(checked) => handlePermissionChange(key, !!checked)}
                        className="mt-0.5"
                      />
                      <div className="flex-1">
                        <span className="text-sm flex items-center gap-2">
                          {permissionLabels[key]}
                          {hasChanged && (
                            <Badge
                              variant={isEnabled ? 'default' : 'secondary'}
                              className="text-[10px] px-1 py-0"
                            >
                              {isEnabled ? 'Added' : 'Removed'}
                            </Badge>
                          )}
                        </span>
                        <p className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                          {permissionDescriptions[key]}
                        </p>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            {canDelete && (
              <Button
                variant="ghost"
                className="text-red-600 dark:text-red-400 hover:text-red-700 dark:text-red-400 hover:bg-red-50 mr-auto"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Remove
              </Button>
            )}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving || !name.trim()}>
              {isSaving ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>
              This will deactivate {user?.name}&apos;s account. They will no longer be able to log in.
              This action can be undone by an admin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
