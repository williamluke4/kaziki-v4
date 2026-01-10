import { UserRole, BillingStatus, AssignedToType, TaskInstanceStatus } from '@prisma/client'

export type { UserRole, BillingStatus, AssignedToType, TaskInstanceStatus }

export interface Permissions {
  canManageTasks: boolean
  canToggleRoutines: boolean
  canManageRoutines: boolean
  canManageCalendar: boolean
  canManageUsers: boolean
  canManageDepartments: boolean
  canManageFeeds: boolean
  canManageBilling: boolean
  canViewLogs: boolean
}

export interface RecurrenceConfig {
  type: 'daily' | 'weekly' | 'fortnightly' | 'monthly' | 'custom'
  interval: number
  daysOfWeek?: number[]
  dayOfMonth?: number
  weekOfMonth?: number
  dayOfWeekInMonth?: number
}

export interface DeviceData {
  organisationId: string
  organisationName: string
  recentUsers: Array<{
    id: string
    name: string
  }>
  rememberedUserId?: string
}

export interface SetupChecklist {
  hasDepartment: boolean
  hasInvitedTeamMember: boolean
  hasRoutine: boolean
  hasTask: boolean
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}
