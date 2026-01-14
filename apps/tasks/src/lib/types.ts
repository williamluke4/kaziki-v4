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

export type FrequencyType =
  | 'once'      // One-time task (default) - no recurrence
  | 'daily'     // Every day
  | 'weekly'    // Specific days of week
  | 'monthly'   // Specific day of month
  | 'custom'    // Every N days/weeks (interval-based)

export interface RecurrenceConfig {
  type: FrequencyType
  interval?: number                    // For custom: every N units
  unit?: 'days' | 'weeks'              // For custom: interval unit
  daysOfWeek?: number[]                // For weekly: [0=Sun, 1=Mon, ... 6=Sat]
  dayOfMonth?: number                  // For monthly: 1-31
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
