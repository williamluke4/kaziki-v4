import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { startOfDay, subDays } from 'date-fns'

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
    const cursor = searchParams.get('cursor')
    const limit = 50

    // Calculate date filter
    let dateFilter: Date
    const now = new Date()
    switch (filter) {
      case 'today':
        dateFilter = startOfDay(now)
        break
      case 'last7days':
        dateFilter = startOfDay(subDays(now, 7))
        break
      case 'last30days':
        dateFilter = startOfDay(subDays(now, 30))
        break
      default:
        dateFilter = startOfDay(subDays(now, 7))
    }

    // Build query
    const entries = await prisma.logEntry.findMany({
      where: {
        organisationId: user.organisationId,
        createdAt: { gte: dateFilter },
        ...(cursor && { id: { lt: cursor } })
      },
      include: {
        user: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1
    })

    // Check if there are more entries
    const hasMore = entries.length > limit
    const data = hasMore ? entries.slice(0, limit) : entries
    const nextCursor = hasMore ? data[data.length - 1].id : null

    return NextResponse.json({
      success: true,
      data: {
        entries: data,
        nextCursor,
        hasMore
      }
    })
  } catch (error) {
    console.error('Get activity error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get activity' },
      { status: 500 }
    )
  }
}
