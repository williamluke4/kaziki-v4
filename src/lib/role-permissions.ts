import { Permissions } from './types'

// Default permissions for each role
export const roleDefaultPermissions: Record<'admin' | 'manager' | 'user', Permissions> = {
  admin: {
    canManageTasks: true,
    canToggleRoutines: true,
    canManageRoutines: true,
    canManageCalendar: true,
    canManageUsers: true,
    canManageDepartments: true,
    canManageFeeds: true,
    canManageBilling: true,
    canViewLogs: true
  },
  manager: {
    canManageTasks: true,
    canToggleRoutines: true,
    canManageRoutines: true,
    canManageCalendar: true,
    canManageUsers: false,
    canManageDepartments: false,
    canManageFeeds: false,
    canManageBilling: false,
    canViewLogs: true
  },
  user: {
    canManageTasks: false,
    canToggleRoutines: false,
    canManageRoutines: false,
    canManageCalendar: false,
    canManageUsers: false,
    canManageDepartments: false,
    canManageFeeds: false,
    canManageBilling: false,
    canViewLogs: false
  }
}

export function getDefaultPermissions(role: 'admin' | 'manager' | 'user'): Permissions {
  return { ...roleDefaultPermissions[role] }
}

// Permission labels for UI display
export const permissionLabels: Record<keyof Permissions, string> = {
  canManageTasks: 'Manage tasks',
  canToggleRoutines: 'Toggle routines',
  canManageRoutines: 'Manage routines',
  canManageCalendar: 'Manage calendar',
  canManageUsers: 'Manage users',
  canManageDepartments: 'Manage departments',
  canManageFeeds: 'Manage calendar feeds',
  canManageBilling: 'Manage billing',
  canViewLogs: 'View activity logs'
}

// Permission descriptions for tooltips
export const permissionDescriptions: Record<keyof Permissions, string> = {
  canManageTasks: 'Create, edit, and delete tasks',
  canToggleRoutines: 'Turn routines on and off',
  canManageRoutines: 'Create, edit, and delete routines',
  canManageCalendar: 'Manage calendar events and event types',
  canManageUsers: 'Invite, edit, and remove team members',
  canManageDepartments: 'Create, edit, and delete departments',
  canManageFeeds: 'Manage external calendar feed integrations',
  canManageBilling: 'View and manage billing settings',
  canViewLogs: 'View the activity log'
}
