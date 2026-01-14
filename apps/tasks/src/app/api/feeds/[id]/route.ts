import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { validateFeedUrl } from '@/lib/ical-parser'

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
    if (!permissions.canManageFeeds && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Check feed belongs to organisation
    const existingFeed = await prisma.calendarFeed.findFirst({
      where: { id, organisationId: user.organisationId }
    })

    if (!existingFeed) {
      return NextResponse.json(
        { success: false, error: 'Feed not found' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { name, url, eventTypeId, syncIntervalMinutes, isActive } = body

    // If URL changed, validate it
    if (url && url !== existingFeed.url) {
      const validation = await validateFeedUrl(url)
      if (!validation.valid) {
        return NextResponse.json(
          { success: false, error: validation.error || 'Invalid feed URL' },
          { status: 400 }
        )
      }
    }

    // If event type changed, verify it
    if (eventTypeId && eventTypeId !== existingFeed.eventTypeId) {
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

    const feed = await prisma.calendarFeed.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(url && { url }),
        ...(eventTypeId && { eventTypeId }),
        ...(syncIntervalMinutes && { syncIntervalMinutes }),
        ...(typeof isActive === 'boolean' && { isActive })
      },
      include: {
        eventType: { select: { id: true, name: true, color: true } }
      }
    })

    return NextResponse.json({
      success: true,
      data: feed
    })
  } catch (error) {
    console.error('Update feed error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update feed' },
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
    if (!permissions.canManageFeeds && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    // Check feed belongs to organisation
    const feed = await prisma.calendarFeed.findFirst({
      where: { id, organisationId: user.organisationId }
    })

    if (!feed) {
      return NextResponse.json(
        { success: false, error: 'Feed not found' },
        { status: 404 }
      )
    }

    await prisma.calendarFeed.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Feed deleted'
    })
  } catch (error) {
    console.error('Delete feed error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete feed' },
      { status: 500 }
    )
  }
}
