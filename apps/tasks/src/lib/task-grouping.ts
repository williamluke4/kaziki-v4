/**
 * Task Grouping Utilities
 *
 * Provides consistent task organization across My Tasks and Manage Tasks pages:
 * - Primary: Group by Department (alphabetically)
 * - Secondary: Group by Label within department (alphabetically, "No label" last)
 * - Tertiary: Group by scheduled time within label groups
 */

export interface TaskWithGroupingInfo {
  id: string
  name: string
  description?: string | null
  scheduledTimes?: string[]
  assignedDepartment?: { id: string; name: string } | null
  assignedUser?: { id: string; name: string } | null
  label?: { id: string; name: string } | null
  [key: string]: unknown
}

export interface TimeGroup<T> {
  time: string | null // null means "Anytime" (no scheduled time)
  formattedTime: string // e.g., "9:00 AM" or "Anytime"
  tasks: T[]
}

export interface LabelGroup<T> {
  labelId: string | null
  labelName: string | null
  timeGroups: TimeGroup<T>[]
  tasks: T[] // Kept for backwards compatibility
}

export interface DepartmentGroup<T> {
  departmentId: string | null
  departmentName: string | null
  labelGroups: LabelGroup<T>[]
  totalTasks: number
}

/**
 * Format a 24h time string to 12h format
 */
function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const h = hours % 12 || 12
  const ampm = hours >= 12 ? 'PM' : 'AM'
  return `${h}:${minutes.toString().padStart(2, '0')} ${ampm}`
}

/**
 * Sort tasks by their first scheduled time (chronologically)
 * Tasks without scheduled times go to the end
 */
export function sortTasksByScheduledTime<T extends TaskWithGroupingInfo>(tasks: T[]): T[] {
  return [...tasks].sort((a, b) => {
    const timeA = a.scheduledTimes?.[0] || '23:59'
    const timeB = b.scheduledTimes?.[0] || '23:59'
    return timeA.localeCompare(timeB)
  })
}

/**
 * Group tasks by their first scheduled time
 */
function groupTasksByTime<T extends TaskWithGroupingInfo>(tasks: T[]): TimeGroup<T>[] {
  const timeMap = new Map<string | null, T[]>()

  for (const task of tasks) {
    const time = task.scheduledTimes?.[0] || null
    if (!timeMap.has(time)) {
      timeMap.set(time, [])
    }
    timeMap.get(time)!.push(task)
  }

  const timeGroups: TimeGroup<T>[] = []

  Array.from(timeMap.entries()).forEach(([time, timeTasks]) => {
    timeGroups.push({
      time,
      formattedTime: time ? formatTime(time) : 'Anytime',
      tasks: timeTasks
    })
  })

  // Sort time groups: chronologically, with null (Anytime) last
  timeGroups.sort((a, b) => {
    if (a.time === null && b.time === null) return 0
    if (a.time === null) return 1
    if (b.time === null) return -1
    return a.time.localeCompare(b.time)
  })

  return timeGroups
}

/**
 * Group tasks by department, then by label within each department,
 * then by scheduled time within each label group.
 *
 * Returns an array of department groups, each containing label subgroups,
 * each containing time subgroups.
 * Departments are sorted alphabetically, with "Unassigned" last.
 * Labels are sorted alphabetically within each department, with "No label" last.
 * Times are sorted chronologically within each label, with "Anytime" last.
 */
export function groupTasksByDepartmentAndLabel<T extends TaskWithGroupingInfo>(
  tasks: T[]
): DepartmentGroup<T>[] {
  // First, group tasks by department
  const departmentMap = new Map<string | null, T[]>()

  for (const task of tasks) {
    // If task is assigned to a user directly (not via department), use 'personal' as department ID
    const deptId = task.assignedDepartment?.id || (task.assignedUser ? 'personal' : null)
    if (!departmentMap.has(deptId)) {
      departmentMap.set(deptId, [])
    }
    departmentMap.get(deptId)!.push(task)
  }

  // Convert to department groups with label subgroups
  const departmentGroups: DepartmentGroup<T>[] = []

  Array.from(departmentMap.entries()).forEach(([deptId, deptTasks]) => {
    const firstTask = deptTasks[0]
    // Show "Personal" for tasks assigned to users directly, or the department name, or null
    const departmentName = deptId === 'personal'
      ? 'Personal'
      : firstTask?.assignedDepartment?.name || null

    // Group tasks by label within this department
    const labelMap = new Map<string | null, T[]>()

    for (const task of deptTasks) {
      const labelId = task.label?.id || null
      if (!labelMap.has(labelId)) {
        labelMap.set(labelId, [])
      }
      labelMap.get(labelId)!.push(task)
    }

    // Convert label map to sorted array of label groups with time subgroups
    const labelGroups: LabelGroup<T>[] = []

    Array.from(labelMap.entries()).forEach(([labelId, labelTasks]) => {
      const firstLabelTask = labelTasks[0]
      const sortedTasks = sortTasksByScheduledTime(labelTasks)
      const timeGroups = groupTasksByTime(labelTasks)

      labelGroups.push({
        labelId,
        labelName: firstLabelTask?.label?.name || null,
        timeGroups,
        tasks: sortedTasks // For backwards compatibility
      })
    })

    // Sort label groups: alphabetically, with null (No label) last
    labelGroups.sort((a, b) => {
      if (a.labelName === null && b.labelName === null) return 0
      if (a.labelName === null) return 1
      if (b.labelName === null) return -1
      return a.labelName.localeCompare(b.labelName)
    })

    departmentGroups.push({
      departmentId: deptId,
      departmentName,
      labelGroups,
      totalTasks: deptTasks.length
    })
  })

  // Sort department groups: alphabetically, with null (Unassigned) last
  departmentGroups.sort((a, b) => {
    if (a.departmentName === null && b.departmentName === null) return 0
    if (a.departmentName === null) return 1
    if (b.departmentName === null) return -1
    return a.departmentName.localeCompare(b.departmentName)
  })

  return departmentGroups
}

/**
 * Flatten grouped tasks back to a sorted array
 * Useful when you just need the sorted order without rendering groups
 */
export function flattenGroupedTasks<T extends TaskWithGroupingInfo>(
  groups: DepartmentGroup<T>[]
): T[] {
  const result: T[] = []
  for (const dept of groups) {
    for (const label of dept.labelGroups) {
      for (const timeGroup of label.timeGroups) {
        result.push(...timeGroup.tasks)
      }
    }
  }
  return result
}
