import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const start = request.nextUrl.searchParams.get('start')
    const end = request.nextUrl.searchParams.get('end')

    const whereClause: {
      organisationId: string
      startDate?: { gte?: Date; lte?: Date }
      endDate?: { gte?: Date; lte?: Date }
      OR?: Array<{
        startDate?: { gte?: Date; lte?: Date }
        endDate?: { gte?: Date; lte?: Date }
        AND?: Array<{
          startDate?: { lte?: Date }
          endDate?: { gte?: Date }
        }>
      }>
    } = {
      organisationId: session.organisationId
    }

    // If date range specified, filter events that overlap with the range
    if (start && end) {
      const startDate = new Date(start)
      const endDate = new Date(end)

      whereClause.OR = [
        // Event starts within range
        { startDate: { gte: startDate, lte: endDate } },
        // Event ends within range
        { endDate: { gte: startDate, lte: endDate } },
        // Event spans entire range
        { AND: [{ startDate: { lte: startDate } }, { endDate: { gte: endDate } }] }
      ]
    }

    const events = await prisma.event.findMany({
      where: whereClause,
      include: {
        eventType: {
          select: { id: true, name: true, color: true }
        },
        user: {
          select: { id: true, name: true }
        }
      },
      orderBy: { startDate: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: events
    })
  } catch (error) {
    console.error('Get events error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get events' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const permissions = user.permissions as unknown as Permissions
    if (!permissions.canManageCalendar && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { eventTypeId, title, description, startDate, endDate, allDay = true } = body

    if (!eventTypeId || !title || !startDate) {
      return NextResponse.json(
        { success: false, error: 'Event type, title, and start date are required' },
        { status: 400 }
      )
    }

    // Verify event type belongs to user's organisation
    const eventType = await prisma.eventType.findFirst({
      where: {
        id: eventTypeId,
        organisationId: user.organisationId
      }
    })

    if (!eventType) {
      return NextResponse.json(
        { success: false, error: 'Event type not found' },
        { status: 404 }
      )
    }

    // If no end date, use start date (single day event)
    const eventEndDate = endDate ? new Date(endDate) : new Date(startDate)

    const event = await prisma.event.create({
      data: {
        organisationId: user.organisationId,
        eventTypeId,
        userId: user.id,
        title,
        description,
        startDate: new Date(startDate),
        endDate: eventEndDate,
        allDay
      },
      include: {
        eventType: {
          select: { id: true, name: true, color: true }
        },
        user: {
          select: { id: true, name: true }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: event
    })
  } catch (error) {
    console.error('Create event error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create event' },
      { status: 500 }
    )
  }
}
