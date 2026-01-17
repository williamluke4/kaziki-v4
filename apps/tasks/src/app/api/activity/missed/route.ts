import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { startOfDay, endOfDay, subDays } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check permission
    const permissions = user.permissions as unknown as Permissions
    if (!permissions.canViewLogs && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Parse query params
    const searchParams = request.nextUrl.searchParams
    const filter = searchParams.get('filter') || 'last7days'
    const departmentId = searchParams.get('departmentId')
    const userId = searchParams.get('userId')
    const cursor = searchParams.get('cursor')
    const limit = 50

    // Calculate date filter
    const now = new Date()
    let startDate: Date
    let endDate: Date = endOfDay(subDays(now, 1)) // End at yesterday (tasks from today aren't missed yet)

    switch (filter) {
      case 'yesterday':
        startDate = startOfDay(subDays(now, 1))
        endDate = endOfDay(subDays(now, 1))
        break
      case 'last7days':
        startDate = startOfDay(subDays(now, 7))
        break
      case 'last30days':
        startDate = startOfDay(subDays(now, 30))
        break
      default:
        startDate = startOfDay(subDays(now, 7))
    }

    // Build where clause for filtering
    const whereClause: Record<string, unknown> = {
      task: { organisationId: user.organisationId },
      dueDate: { gte: startDate, lte: endDate },
      status: 'pending' // Pending tasks past their due date = missed
    }

    // Add department filter
    if (departmentId) {
      whereClause.task = {
        ...whereClause.task as Record<string, unknown>,
        assignedToDepartmentId: departmentId
      }
    }

    // Add user filter
    if (userId) {
      whereClause.task = {
        ...whereClause.task as Record<string, unknown>,
        assignedToUserId: userId
      }
    }

    // Add cursor for pagination
    if (cursor) {
      whereClause.id = { lt: cursor }
    }

    // Fetch missed task instances
    const missedInstances = await prisma.taskInstance.findMany({
      where: whereClause,
      include: {
        task: {
          include: {
            assignedDepartment: { select: { id: true, name: true } },
            assignedUser: { select: { id: true, name: true } },
            routine: { select: { id: true, name: true } }
          }
        }
      },
      orderBy: { dueDate: 'desc' },
      take: limit + 1
    })

    // Check if there are more entries
    const hasMore = missedInstances.length > limit
    const data = hasMore ? missedInstances.slice(0, limit) : missedInstances
    const nextCursor = hasMore ? data[data.length - 1].id : null

    // Get departments and users for filter dropdowns
    const [departments, users] = await Promise.all([
      prisma.department.findMany({
        where: { organisationId: user.organisationId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      }),
      prisma.user.findMany({
        where: { organisationId: user.organisationId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      })
    ])

    return NextResponse.json({
      success: true,
      data: {
        entries: data.map(instance => ({
          id: instance.id,
          taskId: instance.task.id,
          taskName: instance.task.name,
          dueDate: instance.dueDate,
          assignedTo: instance.task.assignedDepartment?.name || instance.task.assignedUser?.name || 'Unassigned',
          assignedDepartment: instance.task.assignedDepartment,
          assignedUser: instance.task.assignedUser,
          routine: instance.task.routine
        })),
        nextCursor,
        hasMore,
        filters: {
          departments,
          users
        }
      }
    })
  } catch (error) {
    console.error('Get missed tasks error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get missed tasks' },
      { status: 500 }
    )
  }
}
