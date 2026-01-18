import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { startOfDay, subDays, endOfDay, differenceInMinutes, startOfWeek, endOfWeek, format } from 'date-fns'

interface StaffPerformance {
  userId: string
  userName: string
  totalAssigned: number
  completedOnTime: number
  completedLate: number
  missed: number
  performanceScore: number
}

interface DepartmentPerformance {
  departmentId: string
  departmentName: string
  totalTasks: number
  completedTasks: number
  completionRate: number
}

interface MostMissedTask {
  taskId: string
  taskName: string
  routineName: string
  missCount: number
}

interface StaffWorkload {
  userId: string
  userName: string
  totalAssigned: number
  completed: number
  pending: number
}

interface DayActivity {
  dayName: string
  date: string
  totalTasks: number
  completedTasks: number
  completionRate: number
}

interface WeekComparison {
  thisWeek: { total: number; completed: number; rate: number }
  lastWeek: { total: number; completed: number; rate: number }
  changePercent: number
  trend: 'up' | 'down' | 'same'
}

export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      )
    }

    const now = new Date()
    const yesterday = subDays(startOfDay(now), 1)
    const yesterdayEnd = endOfDay(yesterday)
    const thirtyDaysAgo = subDays(now, 30)
    const sevenDaysAgo = subDays(now, 7)
    const fourteenDaysAgo = subDays(now, 14)

    // Week boundaries for week-over-week comparison
    const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 })
    const thisWeekEnd = endOfWeek(now, { weekStartsOn: 1 })
    const lastWeekStart = subDays(thisWeekStart, 7)
    const lastWeekEnd = subDays(thisWeekEnd, 7)

    // Check if organization is less than 7 days old
    const organisation = await prisma.organisation.findUnique({
      where: { id: user.organisationId },
      select: { createdAt: true }
    })

    const isOrgNew = organisation ? organisation.createdAt > sevenDaysAgo : false

    // Get missed tasks from yesterday
    const missedTasksYesterday = await prisma.taskInstance.findMany({
      where: {
        task: { organisationId: user.organisationId },
        dueDate: { gte: yesterday, lte: yesterdayEnd },
        status: 'pending'
      },
      include: {
        task: {
          include: {
            assignedDepartment: { select: { id: true, name: true } },
            assignedUser: { select: { id: true, name: true } },
            routine: { select: { id: true, name: true } }
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    })

    // Get all users and departments
    const [orgUsers, orgDepartments] = await Promise.all([
      prisma.user.findMany({
        where: { organisationId: user.organisationId },
        select: { id: true, name: true }
      }),
      prisma.department.findMany({
        where: { organisationId: user.organisationId },
        select: { id: true, name: true }
      })
    ])

    // Get all task instances for last 30 days
    const allInstances30Days = await prisma.taskInstance.findMany({
      where: {
        task: { organisationId: user.organisationId },
        dueDate: { gte: thirtyDaysAgo, lte: now }
      },
      include: {
        task: {
          select: {
            id: true,
            name: true,
            scheduledTimes: true,
            assignedToUserId: true,
            assignedToDepartmentId: true,
            routine: { select: { id: true, name: true } }
          }
        }
      }
    })

    // Get department memberships
    const userDepartments = await prisma.userDepartment.findMany({
      where: { user: { organisationId: user.organisationId } },
      select: { userId: true, departmentId: true }
    })

    const deptToUsers = new Map<string, string[]>()
    userDepartments.forEach(ud => {
      if (!deptToUsers.has(ud.departmentId)) {
        deptToUsers.set(ud.departmentId, [])
      }
      deptToUsers.get(ud.departmentId)!.push(ud.userId)
    })

    // ============ STAFF PERFORMANCE ============
    const performanceMap = new Map<string, {
      totalAssigned: number
      completedOnTime: number
      completedLate: number
      missed: number
    }>()

    orgUsers.forEach(u => {
      performanceMap.set(u.id, {
        totalAssigned: 0,
        completedOnTime: 0,
        completedLate: 0,
        missed: 0
      })
    })

    allInstances30Days.forEach(instance => {
      const taskUserId = instance.task.assignedToUserId
      const taskDeptId = instance.task.assignedToDepartmentId

      if (taskUserId && performanceMap.has(taskUserId)) {
        performanceMap.get(taskUserId)!.totalAssigned++
        if (instance.status === 'pending') {
          performanceMap.get(taskUserId)!.missed++
        }
      } else if (taskDeptId && deptToUsers.has(taskDeptId)) {
        deptToUsers.get(taskDeptId)!.forEach(userId => {
          if (performanceMap.has(userId)) {
            performanceMap.get(userId)!.totalAssigned++
            if (instance.status === 'pending') {
              performanceMap.get(userId)!.missed++
            }
          }
        })
      }

      // Count on-time completions
      if (instance.status === 'completed' && instance.completedBy && performanceMap.has(instance.completedBy)) {
        const perf = performanceMap.get(instance.completedBy)!
        const scheduledTimes = instance.task.scheduledTimes as string[] || []
        let isOnTime = false

        if (scheduledTimes.length > 0 && instance.completedAt) {
          const [hours, minutes] = scheduledTimes[0].split(':').map(Number)
          const scheduledDateTime = new Date(instance.dueDate)
          scheduledDateTime.setHours(hours, minutes, 0, 0)
          const minutesDiff = differenceInMinutes(instance.completedAt, scheduledDateTime)
          isOnTime = minutesDiff >= -60 && minutesDiff <= 120
        } else if (instance.completedAt) {
          isOnTime = startOfDay(instance.completedAt).getTime() === startOfDay(instance.dueDate).getTime()
        }

        if (isOnTime) {
          perf.completedOnTime++
        } else {
          perf.completedLate++
        }
      }
    })

    const staffPerformance: StaffPerformance[] = orgUsers
      .map(u => {
        const perf = performanceMap.get(u.id)!
        const performanceScore = perf.totalAssigned > 0
          ? Math.round((perf.completedOnTime / perf.totalAssigned) * 100)
          : 0
        return {
          userId: u.id,
          userName: u.name,
          totalAssigned: perf.totalAssigned,
          completedOnTime: perf.completedOnTime,
          completedLate: perf.completedLate,
          missed: perf.missed,
          performanceScore
        }
      })
      .filter(p => p.totalAssigned > 0)
      .sort((a, b) => b.performanceScore - a.performanceScore)

    const topPerformers = staffPerformance.slice(0, 3)
    const lowerPerformers = staffPerformance.length > 3 ? staffPerformance.slice(-3).reverse() : []

    // ============ DEPARTMENT PERFORMANCE ============
    const deptPerformanceMap = new Map<string, { total: number; completed: number }>()
    orgDepartments.forEach(d => {
      deptPerformanceMap.set(d.id, { total: 0, completed: 0 })
    })

    allInstances30Days.forEach(instance => {
      const deptId = instance.task.assignedToDepartmentId
      if (deptId && deptPerformanceMap.has(deptId)) {
        const perf = deptPerformanceMap.get(deptId)!
        perf.total++
        if (instance.status === 'completed') {
          perf.completed++
        }
      }
    })

    const departmentPerformance: DepartmentPerformance[] = orgDepartments
      .map(d => {
        const perf = deptPerformanceMap.get(d.id)!
        return {
          departmentId: d.id,
          departmentName: d.name,
          totalTasks: perf.total,
          completedTasks: perf.completed,
          completionRate: perf.total > 0 ? Math.round((perf.completed / perf.total) * 100) : 0
        }
      })
      .filter(d => d.totalTasks > 0)
      .sort((a, b) => b.completionRate - a.completionRate)

    // ============ TOP 10 MOST MISSED TASKS ============
    const missedTaskCounts = new Map<string, { task: typeof allInstances30Days[0]['task']; count: number }>()

    allInstances30Days.forEach(instance => {
      if (instance.status === 'pending' && instance.dueDate < now) {
        const taskId = instance.task.id
        if (!missedTaskCounts.has(taskId)) {
          missedTaskCounts.set(taskId, { task: instance.task, count: 0 })
        }
        missedTaskCounts.get(taskId)!.count++
      }
    })

    const mostMissedTasks: MostMissedTask[] = Array.from(missedTaskCounts.entries())
      .map(([taskId, data]) => ({
        taskId,
        taskName: data.task.name,
        routineName: data.task.routine?.name || 'No routine',
        missCount: data.count
      }))
      .sort((a, b) => b.missCount - a.missCount)
      .slice(0, 10)

    // ============ STAFF WORKLOAD DISTRIBUTION ============
    const workloadMap = new Map<string, { totalAssigned: number; completed: number; pending: number }>()
    orgUsers.forEach(u => {
      workloadMap.set(u.id, { totalAssigned: 0, completed: 0, pending: 0 })
    })

    allInstances30Days.forEach(instance => {
      const taskUserId = instance.task.assignedToUserId
      const taskDeptId = instance.task.assignedToDepartmentId

      const addToWorkload = (userId: string) => {
        if (workloadMap.has(userId)) {
          const wl = workloadMap.get(userId)!
          wl.totalAssigned++
          if (instance.status === 'completed') {
            wl.completed++
          } else {
            wl.pending++
          }
        }
      }

      if (taskUserId) {
        addToWorkload(taskUserId)
      } else if (taskDeptId && deptToUsers.has(taskDeptId)) {
        deptToUsers.get(taskDeptId)!.forEach(addToWorkload)
      }
    })

    const staffWorkload: StaffWorkload[] = orgUsers
      .map(u => {
        const wl = workloadMap.get(u.id)!
        return {
          userId: u.id,
          userName: u.name,
          totalAssigned: wl.totalAssigned,
          completed: wl.completed,
          pending: wl.pending
        }
      })
      .filter(w => w.totalAssigned > 0)
      .sort((a, b) => b.totalAssigned - a.totalAssigned)

    // ============ ACTIVITY BY DAY OF WEEK (Last 7 days) ============
    const dayActivityMap = new Map<string, { total: number; completed: number }>()

    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = subDays(now, i)
      const dateKey = format(date, 'yyyy-MM-dd')
      dayActivityMap.set(dateKey, { total: 0, completed: 0 })
    }

    allInstances30Days.forEach(instance => {
      const dateKey = format(instance.dueDate, 'yyyy-MM-dd')
      if (dayActivityMap.has(dateKey)) {
        const activity = dayActivityMap.get(dateKey)!
        activity.total++
        if (instance.status === 'completed') {
          activity.completed++
        }
      }
    })

    const activityByDay: DayActivity[] = Array.from(dayActivityMap.entries())
      .map(([dateKey, data]) => ({
        dayName: format(new Date(dateKey), 'EEE'),
        date: dateKey,
        totalTasks: data.total,
        completedTasks: data.completed,
        completionRate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0
      }))

    // ============ WEEK-OVER-WEEK COMPARISON ============
    const thisWeekInstances = allInstances30Days.filter(i =>
      i.dueDate >= thisWeekStart && i.dueDate <= thisWeekEnd
    )
    const lastWeekInstances = allInstances30Days.filter(i =>
      i.dueDate >= lastWeekStart && i.dueDate <= lastWeekEnd
    )

    const thisWeekTotal = thisWeekInstances.length
    const thisWeekCompleted = thisWeekInstances.filter(i => i.status === 'completed').length
    const thisWeekRate = thisWeekTotal > 0 ? Math.round((thisWeekCompleted / thisWeekTotal) * 100) : 0

    const lastWeekTotal = lastWeekInstances.length
    const lastWeekCompleted = lastWeekInstances.filter(i => i.status === 'completed').length
    const lastWeekRate = lastWeekTotal > 0 ? Math.round((lastWeekCompleted / lastWeekTotal) * 100) : 0

    const changePercent = thisWeekRate - lastWeekRate
    const trend: 'up' | 'down' | 'same' = changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'same'

    const weekComparison: WeekComparison = {
      thisWeek: { total: thisWeekTotal, completed: thisWeekCompleted, rate: thisWeekRate },
      lastWeek: { total: lastWeekTotal, completed: lastWeekCompleted, rate: lastWeekRate },
      changePercent: Math.abs(changePercent),
      trend
    }

    return NextResponse.json({
      success: true,
      data: {
        missedTasksYesterday: missedTasksYesterday.map(i => ({
          id: i.id,
          taskName: i.task.name,
          dueDate: i.dueDate,
          assignedTo: i.task.assignedDepartment?.name || i.task.assignedUser?.name || 'Unassigned',
          routine: i.task.routine?.name
        })),
        staffRankings: {
          topPerformers,
          lowerPerformers,
          allStaff: staffPerformance
        },
        departmentPerformance,
        mostMissedTasks,
        staffWorkload,
        activityByDay,
        weekComparison,
        isOrgNew
      }
    })
  } catch (error) {
    console.error('Admin dashboard stats error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    )
  }
}
