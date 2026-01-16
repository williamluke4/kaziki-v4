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
  { id: 'turnover', name: 'Guest Turnover', departmentId: 'housekeeping' },
  { id: 'laundry', name: 'Laundry', departmentId: 'housekeeping' }
]

// Sample tasks - only Housekeeping tasks (what Mary sees)
// All assigned to "Housekeeping" department, Mary completes them
export const initialDemoTasks: DemoTask[] = [
  // Morning Clean tasks (Daily)
  {
    id: '1',
    name: 'Sweep verandah and entrance',
    departmentId: 'housekeeping',
    labelId: 'morning-clean',
    assignee: 'Housekeeping',
    dueTime: '7:00 AM',
    recurrence: 'Daily',
    isCompleted: true,
    isOverdue: false,
    completedBy: 'Mary',
    completedAt: '6:52 AM'
  },
  {
    id: '2',
    name: 'Clean pool deck furniture',
    departmentId: 'housekeeping',
    labelId: 'morning-clean',
    assignee: 'Housekeeping',
    dueTime: '8:00 AM',
    recurrence: 'Daily',
    isCompleted: true,
    isOverdue: false,
    completedBy: 'Mary',
    completedAt: '7:45 AM'
  },
  {
    id: '3',
    name: 'Wipe down outdoor tables',
    departmentId: 'housekeeping',
    labelId: 'morning-clean',
    assignee: 'Housekeeping',
    dueTime: '8:30 AM',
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
    dueTime: '9:00 AM',
    recurrence: 'Daily',
    isCompleted: false,
    isOverdue: false
  },

  // Guest Turnover tasks
  {
    id: '4',
    name: 'Prepare Room 4 for check-in',
    description: 'Full turnover - new guest arriving 2pm',
    departmentId: 'housekeeping',
    labelId: 'turnover',
    assignee: 'Housekeeping',
    dueTime: '1:00 PM',
    isCompleted: false,
    isOverdue: false
  },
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
  {
    id: '6',
    name: 'Restock minibar Room 1',
    departmentId: 'housekeeping',
    labelId: 'turnover',
    assignee: 'Housekeeping',
    isCompleted: false,
    isOverdue: false
  },

  // Laundry tasks
  {
    id: '7',
    name: 'Wash guest towels',
    departmentId: 'housekeeping',
    labelId: 'laundry',
    assignee: 'Housekeeping',
    dueTime: '10:00 AM',
    recurrence: 'Daily',
    isCompleted: false,
    isOverdue: false
  },
  {
    id: '8',
    name: 'Fold and deliver to rooms',
    departmentId: 'housekeeping',
    labelId: 'laundry',
    assignee: 'Housekeeping',
    dueTime: '12:00 PM',
    recurrence: 'Daily',
    isCompleted: false,
    isOverdue: false
  },
  {
    id: '9',
    name: 'Wash bed linens',
    departmentId: 'housekeeping',
    labelId: 'laundry',
    assignee: 'Housekeeping',
    recurrence: 'Weekdays',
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
