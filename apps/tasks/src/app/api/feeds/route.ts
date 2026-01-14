import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { validateFeedUrl } from '@/lib/ical-parser'

export async function GET() {
  try {
    const user = await getCurrentUser()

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

    const feeds = await prisma.calendarFeed.findMany({
      where: { organisationId: user.organisationId },
      include: {
        eventType: { select: { id: true, name: true, color: true } }
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: feeds
    })
  } catch (error) {
    console.error('Get feeds error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get feeds' },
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
    if (!permissions.canManageFeeds && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, url, eventTypeId, syncIntervalMinutes } = body

    if (!name || !url || !eventTypeId) {
      return NextResponse.json(
        { success: false, error: 'Name, URL, and event type are required' },
        { status: 400 }
      )
    }

    // Validate the feed URL
    const validation = await validateFeedUrl(url)
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error || 'Invalid feed URL' },
        { status: 400 }
      )
    }

    // Verify event type belongs to organisation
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

    const feed = await prisma.calendarFeed.create({
      data: {
        name,
        url,
        eventTypeId,
        syncIntervalMinutes: syncIntervalMinutes || 15,
        organisationId: user.organisationId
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
    console.error('Create feed error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create feed' },
      { status: 500 }
    )
  }
}
