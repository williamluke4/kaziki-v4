import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    const { id } = await params

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const event = await prisma.event.findFirst({
      where: {
        id,
        organisationId: user.organisationId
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

    if (!event) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: event
    })
  } catch (error) {
    console.error('Get event error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get event' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    const { id } = await params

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

    // Verify event belongs to user's organisation
    const existingEvent = await prisma.event.findFirst({
      where: {
        id,
        organisationId: user.organisationId
      }
    })

    if (!existingEvent) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { eventTypeId, title, description, startDate, endDate, allDay } = body

    // If eventTypeId is being changed, verify it belongs to user's organisation
    if (eventTypeId && eventTypeId !== existingEvent.eventTypeId) {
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
    }

    const event = await prisma.event.update({
      where: { id },
      data: {
        ...(eventTypeId && { eventTypeId }),
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate && { endDate: new Date(endDate) }),
        ...(allDay !== undefined && { allDay })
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
    console.error('Update event error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update event' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    const { id } = await params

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

    // Verify event belongs to user's organisation
    const event = await prisma.event.findFirst({
      where: {
        id,
        organisationId: user.organisationId
      }
    })

    if (!event) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      )
    }

    await prisma.event.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      data: { id }
    })
  } catch (error) {
    console.error('Delete event error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete event' },
      { status: 500 }
    )
  }
}
