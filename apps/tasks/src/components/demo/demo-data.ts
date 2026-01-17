import { addDays, format, startOfMonth } from 'date-fns'

// Interfaces
export interface DemoDepartment {
  id: string
  name: string
  color: string
}

export interface DemoLabel {
  id: string
  name: string
  departmentId: string
}

export interface DemoTask {
  id: string
  name: string
  description?: string
  departmentId: string
  labelId: string
  assignee: string
  dueTime?: string
  recurrence?: string // e.g., "Daily", "Weekly", "Weekdays"
  isCompleted: boolean
  isOverdue: boolean
  completedBy?: string
  completedAt?: string
}

export interface DemoEventType {
  id: string
  name: string
  color: string
}

export interface DemoEvent {
  id: string
  title: string
  description?: string
  eventTypeId: string
  startDate: string
  endDate: string
}

// Sample departments
export const demoDepartments: DemoDepartment[] = [
  { id: 'housekeeping', name: 'Housekeeping', color: '#3b82f6' }
]

// Sample labels - Housekeeping labels only (what Mary would see)
export const demoLabels: DemoLabel[] = [
  { id: 'morning-clean', name: 'Morning Clean', departmentId: 'housekeeping' },
  { id: 'turnover', name: 'Guest Turnover', departmentId: 'housekeeping' }
]

// Sample tasks - reduced for marketing demo (no scrolling needed)
export const initialDemoTasks: DemoTask[] = [
  // Completed task
  {
    id: '1',
    name: 'Sweep verandah and entrance',
    departmentId: 'housekeeping',
    labelId: 'morning-clean',
    assignee: 'Housekeeping',
    recurrence: 'Daily',
    isCompleted: true,
    isOverdue: false,
    completedBy: 'Mary',
    completedAt: '6:52 AM'
  },

  // Overdue task
  {
    id: '5',
    name: 'Deep clean Room 2',
    description: 'Extended stay checkout',
    departmentId: 'housekeeping',
    labelId: 'turnover',
    assignee: 'Housekeeping',
    recurrence: 'Weekly',
    isCompleted: false,
    isOverdue: true
  },

  // Morning Clean pending tasks
  {
    id: '3',
    name: 'Wipe down outdoor tables',
    departmentId: 'housekeeping',
    labelId: 'morning-clean',
    assignee: 'Housekeeping',
    recurrence: 'Daily',
    isCompleted: false,
    isOverdue: false
  },
  {
    id: '11',
    name: 'Empty outdoor bins',
    departmentId: 'housekeeping',
    labelId: 'morning-clean',
    assignee: 'Housekeeping',
    recurrence: 'Daily',
    isCompleted: false,
    isOverdue: false
  },

  // Guest Turnover pending task
  {
    id: '4',
    name: 'Prepare Room 4 for check-in',
    description: 'New guest arriving 2pm',
    departmentId: 'housekeeping',
    labelId: 'turnover',
    assignee: 'Housekeeping',
    isCompleted: false,
    isOverdue: false
  }
]

// Event types for calendar (darker colors for white text legibility)
export const demoEventTypes: DemoEventType[] = [
  { id: 'guest-stay', name: 'Guest Stay', color: '#3b82f6' },
  { id: 'staff-leave', name: 'Staff Leave', color: '#f97316' },
  { id: 'maintenance', name: 'Maintenance', color: '#22c55e' }
]

// Generate calendar events relative to the viewed month
export function generateDemoEvents(referenceDate: Date = new Date()): DemoEvent[] {
  const monthStart = startOfMonth(referenceDate)

  return [
    {
      id: 'e1',
      title: 'Smith Family',
      description: 'Room 3 - 2 adults, 2 children. Arriving from UK.',
      eventTypeId: 'guest-stay',
      startDate: format(addDays(monthStart, 4), 'yyyy-MM-dd'),
      endDate: format(addDays(monthStart, 7), 'yyyy-MM-dd')
    },
    {
      id: 'e2',
      title: 'Johnson Group',
      description: 'Rooms 1 & 2 - Corporate retreat, 6 guests.',
      eventTypeId: 'guest-stay',
      startDate: format(addDays(monthStart, 12), 'yyyy-MM-dd'),
      endDate: format(addDays(monthStart, 17), 'yyyy-MM-dd')
    },
    {
      id: 'e3',
      title: 'Mary - Annual Leave',
      description: 'Sarah covering housekeeping duties.',
      eventTypeId: 'staff-leave',
      startDate: format(addDays(monthStart, 20), 'yyyy-MM-dd'),
      endDate: format(addDays(monthStart, 22), 'yyyy-MM-dd')
    },
    {
      id: 'e4',
      title: 'Pool Service',
      description: 'Monthly deep clean and chemical balance.',
      eventTypeId: 'maintenance',
      startDate: format(addDays(monthStart, 10), 'yyyy-MM-dd'),
      endDate: format(addDays(monthStart, 10), 'yyyy-MM-dd')
    },
    {
      id: 'e5',
      title: 'Njoroge Family',
      description: 'Room 4 - Repeat guests, anniversary trip.',
      eventTypeId: 'guest-stay',
      startDate: format(addDays(monthStart, 24), 'yyyy-MM-dd'),
      endDate: format(addDays(monthStart, 28), 'yyyy-MM-dd')
    }
  ]
}

// Helper to get label name
export function getLabelName(labelId: string): string {
  return demoLabels.find((l) => l.id === labelId)?.name || ''
}
