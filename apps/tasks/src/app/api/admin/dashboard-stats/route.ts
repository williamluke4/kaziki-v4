import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { startOfDay, subDays, endOfDay, differenceInMinutes, parseISO } from 'date-fns'

interface StaffPerformance {
  userId: string
  userName: string
  totalAssigned: number
  completedOnTime: number
  completedLate: number
  missed: number
  performanceScore: number // Percentage score based on on-time completion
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

    // Only admins can access this endpoint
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

    // Check if organization is less than 7 days old
    const organisation = await prisma.organisation.findUnique({
      where: { id: user.organisationId },
      select: { createdAt: true }
    })

    const isOrgNew = organisation ? organisation.createdAt > sevenDaysAgo : false

    // Get missed tasks from yesterday (pending instances from yesterday that weren't completed)
    const missedTasksYesterday = await prisma.taskInstance.findMany({
      where: {
        task: { organisationId: user.organisationId },
        dueDate: {
          gte: yesterday,
          lte: yesterdayEnd
        },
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

    // Get all users in the organization
    const orgUsers = await prisma.user.findMany({
      where: { organisationId: user.organisationId },
      select: { id: true, name: true }
    })

    // Get task completion data for the last 30 days to calculate performance
    const completedInstances = await prisma.taskInstance.findMany({
      where: {
        task: { organisationId: user.organisationId },
        status: 'completed',
        completedAt: { gte: thirtyDaysAgo },
        completedBy: { not: null }
      },
      select: {
        id: true,
        dueDate: true,
        completedAt: true,
        completedBy: true,
        task: {
          select: {
            scheduledTimes: true,
            assignedToUserId: true,
            assignedToDepartmentId: true
          }
        }
      }
    })

    // Get all instances assigned in the last 30 days (for calculating total workload)
    const allInstances = await prisma.taskInstance.findMany({
      where: {
        task: { organisationId: user.organisationId },
        dueDate: { gte: thirtyDaysAgo, lte: now }
      },
      select: {
        id: true,
        status: true,
        completedBy: true,
        task: {
          select: {
            assignedToUserId: true,
            assignedToDepartmentId: true
          }
        }
      }
    })

    // Get department memberships for calculating workload
    const userDepartments = await prisma.userDepartment.findMany({
      where: {
        user: { organisationId: user.organisationId }
      },
      select: {
        userId: true,
        departmentId: true
      }
    })

    // Build department → users map
    const deptToUsers = new Map<string, string[]>()
    userDepartments.forEach(ud => {
      if (!deptToUsers.has(ud.departmentId)) {
        deptToUsers.set(ud.departmentId, [])
      }
      deptToUsers.get(ud.departmentId)!.push(ud.userId)
    })

    // Calculate performance for each user
    const performanceMap = new Map<string, {
      totalAssigned: number
      completedOnTime: number
      completedLate: number
      missed: number
    }>()

    // Initialize all users
    orgUsers.forEach(u => {
      performanceMap.set(u.id, {
        totalAssigned: 0,
        completedOnTime: 0,
        completedLate: 0,
        missed: 0
      })
    })

    // Calculate total assigned tasks per user
    allInstances.forEach(instance => {
      const taskUserId = instance.task.assignedToUserId
      const taskDeptId = instance.task.assignedToDepartmentId

      // If assigned to user directly
      if (taskUserId && performanceMap.has(taskUserId)) {
        performanceMap.get(taskUserId)!.totalAssigned++
      }
      // If assigned to department, count for all users in that department
      else if (taskDeptId && deptToUsers.has(taskDeptId)) {
        deptToUsers.get(taskDeptId)!.forEach(userId => {
          if (performanceMap.has(userId)) {
            performanceMap.get(userId)!.totalAssigned++
          }
        })
      }

      // Count missed tasks (pending and past due)
      if (instance.status === 'pending') {
        if (taskUserId && performanceMap.has(taskUserId)) {
          performanceMap.get(taskUserId)!.missed++
        } else if (taskDeptId && deptToUsers.has(taskDeptId)) {
          deptToUsers.get(taskDeptId)!.forEach(userId => {
            if (performanceMap.has(userId)) {
              performanceMap.get(userId)!.missed++
            }
          })
        }
      }
    })

    // Calculate on-time vs late completions
    completedInstances.forEach(instance => {
      const completedBy = instance.completedBy
      if (!completedBy || !performanceMap.has(completedBy)) return

      const perf = performanceMap.get(completedBy)!

      // Determine if completed on time
      // "On time" = completed within 60 minutes of scheduled time, or same day if no scheduled time
      const completedAt = instance.completedAt!
      const dueDate = instance.dueDate
      const scheduledTimes = instance.task.scheduledTimes as string[] || []

      let isOnTime = false

      if (scheduledTimes.length > 0) {
        // Has scheduled time - check if completed within reasonable window
        const [hours, minutes] = scheduledTimes[0].split(':').map(Number)
        const scheduledDateTime = new Date(dueDate)
        scheduledDateTime.setHours(hours, minutes, 0, 0)

        const minutesDiff = differenceInMinutes(completedAt, scheduledDateTime)
        // On time if completed within 60 minutes before or after scheduled time
        isOnTime = minutesDiff >= -60 && minutesDiff <= 120
      } else {
        // No scheduled time - on time if completed on the same day
        isOnTime = startOfDay(completedAt).getTime() === startOfDay(dueDate).getTime()
      }

      if (isOnTime) {
        perf.completedOnTime++
      } else {
        perf.completedLate++
      }
    })

    // Build staff rankings
    const staffPerformance: StaffPerformance[] = orgUsers
      .map(u => {
        const perf = performanceMap.get(u.id)!
        const totalCompleted = perf.completedOnTime + perf.completedLate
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
      .filter(p => p.totalAssigned > 0) // Only include users who had tasks assigned
      .sort((a, b) => b.performanceScore - a.performanceScore)

    // Top 3 performers and bottom 3
    const topPerformers = staffPerformance.slice(0, 3)
    const lowerPerformers = staffPerformance.length > 3
      ? staffPerformance.slice(-3).reverse()
      : []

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
        isOrgNew // True if organization is less than 7 days old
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
