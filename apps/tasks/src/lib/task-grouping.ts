/**
 * Task Grouping Utilities
 *
 * Provides consistent task organization across My Tasks and Manage Tasks pages:
 * - Primary: Group by Department (alphabetically)
 * - Secondary: Group by Label within department (alphabetically, "No label" last)
 * - Tertiary: Sort by scheduled time within label groups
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

export interface LabelGroup<T> {
  labelId: string | null
  labelName: string | null
  tasks: T[]
}

export interface DepartmentGroup<T> {
  departmentId: string | null
  departmentName: string | null
  labelGroups: LabelGroup<T>[]
  totalTasks: number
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
 * Group tasks by department, then by label within each department,
 * then sort by scheduled time within each label group.
 *
 * Returns an array of department groups, each containing label subgroups.
 * Departments are sorted alphabetically, with "Unassigned" last.
 * Labels are sorted alphabetically within each department, with "No label" last.
 */
export function groupTasksByDepartmentAndLabel<T extends TaskWithGroupingInfo>(
  tasks: T[]
): DepartmentGroup<T>[] {
  // First, group tasks by department
  const departmentMap = new Map<string | null, T[]>()

  for (const task of tasks) {
    const deptId = task.assignedDepartment?.id || null
    if (!departmentMap.has(deptId)) {
      departmentMap.set(deptId, [])
    }
    departmentMap.get(deptId)!.push(task)
  }

  // Convert to department groups with label subgroups
  const departmentGroups: DepartmentGroup<T>[] = []

  Array.from(departmentMap.entries()).forEach(([deptId, deptTasks]) => {
    const firstTask = deptTasks[0]
    const departmentName = firstTask?.assignedDepartment?.name || null

    // Group tasks by label within this department
    const labelMap = new Map<string | null, T[]>()

    for (const task of deptTasks) {
      const labelId = task.label?.id || null
      if (!labelMap.has(labelId)) {
        labelMap.set(labelId, [])
      }
      labelMap.get(labelId)!.push(task)
    }

    // Convert label map to sorted array of label groups
    const labelGroups: LabelGroup<T>[] = []

    Array.from(labelMap.entries()).forEach(([labelId, labelTasks]) => {
      const firstLabelTask = labelTasks[0]
      labelGroups.push({
        labelId,
        labelName: firstLabelTask?.label?.name || null,
        tasks: sortTasksByScheduledTime(labelTasks)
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
      result.push(...label.tasks)
    }
  }
  return result
}
