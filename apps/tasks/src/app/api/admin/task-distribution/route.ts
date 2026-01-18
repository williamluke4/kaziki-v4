import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  parseISO
} from 'date-fns'
import {
  DayDistribution,
  WeeklyDistribution,
  MonthlyDistribution,
  TaskSummary,
  calculateOverloadThreshold,
  generateRedistributionSuggestions,
  generateMonthCalendar
} from '@/lib/task-distribution'
import type { RecurrenceConfig } from '@/lib/types'

export async function GET(request: NextRequest) {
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

    const searchParams = request.nextUrl.searchParams
    const view = searchParams.get('view') || 'weekly'
    const dateParam = searchParams.get('date')
    const departmentId = searchParams.get('departmentId')
    const routineId = searchParams.get('routineId')

    const baseDate = dateParam ? parseISO(dateParam) : new Date()

    if (view === 'weekly') {
      const distribution = await getWeeklyDistribution(
        user.organisationId,
        baseDate,
        departmentId,
        routineId
      )
      return NextResponse.json({ success: true, data: distribution })
    } else {
      const distribution = await getMonthlyDistribution(
        user.organisationId,
        baseDate,
        departmentId,
        routineId
      )
      return NextResponse.json({ success: true, data: distribution })
    }
  } catch (error) {
    console.error('Task distribution error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch task distribution' },
      { status: 500 }
    )
  }
}

// Helper to check if a task is daily recurring
function isDailyTask(recurrence: unknown): boolean {
  if (!recurrence || typeof recurrence !== 'object') return false
  const config = recurrence as RecurrenceConfig
  return config.type === 'daily'
}

async function getWeeklyDistribution(
  organisationId: string,
  baseDate: Date,
  departmentId?: string | null,
  routineId?: string | null
): Promise<WeeklyDistribution> {
  const weekStart = startOfWeek(baseDate, { weekStartsOn: 1 })
  const weekEnd = endOfWeek(baseDate, { weekStartsOn: 1 })

  // Build filter conditions
  const whereConditions: Record<string, unknown> = {
    task: { organisationId }
  }

  if (departmentId) {
    whereConditions.task = {
      ...whereConditions.task as object,
      assignedToDepartmentId: departmentId
    }
  }

  if (routineId) {
    whereConditions.task = {
      ...whereConditions.task as object,
      routineId
    }
  }

  // Fetch task instances for the week
  const instances = await prisma.taskInstance.findMany({
    where: {
      ...whereConditions,
      dueDate: {
        gte: weekStart,
        lte: weekEnd
      }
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

  // Filter out daily recurring tasks for distribution metrics
  const nonDailyInstances = instances.filter(i => !isDailyTask(i.task.recurrence))

  // Group instances by date (excluding daily tasks)
  const dayMap = new Map<string, TaskSummary[]>()

  nonDailyInstances.forEach(instance => {
    const dateKey = format(instance.dueDate, 'yyyy-MM-dd')

    if (!dayMap.has(dateKey)) {
      dayMap.set(dateKey, [])
    }

    const scheduledTimes = instance.task.scheduledTimes as string[] || []

    dayMap.get(dateKey)!.push({
      id: instance.task.id,
      instanceId: instance.id,
      name: instance.task.name,
      status: instance.status,
      scheduledTime: scheduledTimes[0],
      assignedTo: instance.task.assignedUser?.name || instance.task.assignedDepartment?.name || 'Unassigned',
      departmentId: instance.task.assignedDepartment?.id || undefined,
      departmentName: instance.task.assignedDepartment?.name,
      routineId: instance.task.routineId,
      routineName: instance.task.routine.name
    })
  })

  // Generate days for the week
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd })
  const dailyCounts: number[] = []

  const days: DayDistribution[] = weekDays.map(date => {
    const dateKey = format(date, 'yyyy-MM-dd')
    const tasks = dayMap.get(dateKey) || []
    const totalTasks = tasks.length

    dailyCounts.push(totalTasks)

    return {
      date: dateKey,
      dayName: format(date, 'EEE'),
      dayOfMonth: date.getDate(),
      totalTasks,
      completedTasks: tasks.filter(t => t.status === 'completed').length,
      pendingTasks: tasks.filter(t => t.status === 'pending').length,
      isOverloaded: false,
      tasks
    }
  })

  // Calculate threshold and mark overloaded days
  const overloadThreshold = calculateOverloadThreshold(dailyCounts)
  let overloadedDays = 0

  days.forEach(day => {
    day.isOverloaded = day.totalTasks > overloadThreshold
    if (day.isOverloaded) overloadedDays++
  })

  const totalTasks = dailyCounts.reduce((sum, count) => sum + count, 0)
  const averageTasksPerDay = totalTasks / 7

  const distribution: WeeklyDistribution = {
    weekStart: format(weekStart, 'yyyy-MM-dd'),
    weekEnd: format(weekEnd, 'yyyy-MM-dd'),
    days,
    totalTasks,
    averageTasksPerDay: Math.round(averageTasksPerDay * 10) / 10,
    overloadThreshold,
    overloadedDays
  }

  // Add redistribution suggestions
  const suggestions = generateRedistributionSuggestions(distribution)

  return {
    ...distribution,
    suggestions
  } as WeeklyDistribution & { suggestions: unknown[] }
}

async function getMonthlyDistribution(
  organisationId: string,
  baseDate: Date,
  departmentId?: string | null,
  routineId?: string | null
): Promise<MonthlyDistribution> {
  const monthStart = startOfMonth(baseDate)
  const monthEnd = endOfMonth(baseDate)

  // Build filter conditions
  const whereConditions: Record<string, unknown> = {
    task: { organisationId }
  }

  if (departmentId) {
    whereConditions.task = {
      ...whereConditions.task as object,
      assignedToDepartmentId: departmentId
    }
  }

  if (routineId) {
    whereConditions.task = {
      ...whereConditions.task as object,
      routineId
    }
  }

  // Fetch task instances for the month
  const instances = await prisma.taskInstance.findMany({
    where: {
      ...whereConditions,
      dueDate: {
        gte: monthStart,
        lte: monthEnd
      }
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

  // Filter out daily recurring tasks for distribution metrics
  const nonDailyInstances = instances.filter(i => !isDailyTask(i.task.recurrence))

  // Group instances by date
  const dayMap = new Map<string, TaskSummary[]>()

  nonDailyInstances.forEach(instance => {
    const dateKey = format(instance.dueDate, 'yyyy-MM-dd')

    if (!dayMap.has(dateKey)) {
      dayMap.set(dateKey, [])
    }

    const scheduledTimes = instance.task.scheduledTimes as string[] || []

    dayMap.get(dateKey)!.push({
      id: instance.task.id,
      instanceId: instance.id,
      name: instance.task.name,
      status: instance.status,
      scheduledTime: scheduledTimes[0],
      assignedTo: instance.task.assignedUser?.name || instance.task.assignedDepartment?.name || 'Unassigned',
      departmentId: instance.task.assignedDepartment?.id || undefined,
      departmentName: instance.task.assignedDepartment?.name,
      routineId: instance.task.routineId,
      routineName: instance.task.routine.name
    })
  })

  // Generate calendar grid for the month
  const calendarWeeks = generateMonthCalendar(baseDate.getFullYear(), baseDate.getMonth())
  const dailyCounts: number[] = []

  const weeks: DayDistribution[][] = calendarWeeks.map(week =>
    week.map(date => {
      const dateKey = format(date, 'yyyy-MM-dd')
      const tasks = dayMap.get(dateKey) || []
      const totalTasks = tasks.length

      if (date.getMonth() === baseDate.getMonth()) {
        dailyCounts.push(totalTasks)
      }

      return {
        date: dateKey,
        dayName: format(date, 'EEE'),
        dayOfMonth: date.getDate(),
        totalTasks,
        completedTasks: tasks.filter(t => t.status === 'completed').length,
        pendingTasks: tasks.filter(t => t.status === 'pending').length,
        isOverloaded: false,
        tasks
      }
    })
  )

  // Calculate threshold and mark overloaded days
  const overloadThreshold = calculateOverloadThreshold(dailyCounts)

  weeks.forEach(week => {
    week.forEach(day => {
      day.isOverloaded = day.totalTasks > overloadThreshold
    })
  })

  const totalTasks = dailyCounts.reduce((sum, count) => sum + count, 0)
  const daysInMonth = dailyCounts.length
  const averageTasksPerDay = daysInMonth > 0 ? totalTasks / daysInMonth : 0

  return {
    month: format(baseDate, 'MMMM'),
    year: baseDate.getFullYear(),
    weeks,
    totalTasks,
    averageTasksPerDay: Math.round(averageTasksPerDay * 10) / 10,
    overloadThreshold
  }
}
