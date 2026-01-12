import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { parseICalFeed } from '@/lib/ical-parser'

export async function POST(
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

    // Get the feed
    const feed = await prisma.calendarFeed.findFirst({
      where: { id, organisationId: user.organisationId }
    })

    if (!feed) {
      return NextResponse.json(
        { success: false, error: 'Feed not found' },
        { status: 404 }
      )
    }

    // Fetch and parse the feed
    const result = await parseICalFeed(feed.url)

    if (result.error) {
      // Update feed with error status
      await prisma.calendarFeed.update({
        where: { id },
        data: {
          lastSyncAt: new Date(),
          lastSyncStatus: 'failed',
          lastSyncError: result.error
        }
      })

      return NextResponse.json({
        success: false,
        error: result.error
      }, { status: 400 })
    }

    // Sync events to database
    let created = 0
    let updated = 0

    for (const event of result.events) {
      // Use upsert to create or update based on UID
      const existingEvent = await prisma.event.findFirst({
        where: {
          organisationId: user.organisationId,
          title: event.uid // Using title to store UID as identifier
        }
      })

      if (existingEvent) {
        await prisma.event.update({
          where: { id: existingEvent.id },
          data: {
            title: event.summary,
            description: event.description || null,
            startDate: event.dtstart,
            endDate: event.dtend,
            allDay: event.allDay
          }
        })
        updated++
      } else {
        await prisma.event.create({
          data: {
            organisationId: user.organisationId,
            eventTypeId: feed.eventTypeId,
            title: event.summary,
            description: event.description || null,
            startDate: event.dtstart,
            endDate: event.dtend,
            allDay: event.allDay
          }
        })
        created++
      }
    }

    // Update feed with success status
    const updatedFeed = await prisma.calendarFeed.update({
      where: { id },
      data: {
        lastSyncAt: new Date(),
        lastSyncStatus: 'success',
        lastSyncError: null
      },
      include: {
        eventType: { select: { id: true, name: true, color: true } }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        feed: updatedFeed,
        synced: {
          created,
          updated,
          total: result.events.length
        }
      }
    })
  } catch (error) {
    console.error('Sync feed error:', error)

    // Try to update feed with error status
    try {
      const { id } = await params
      await prisma.calendarFeed.update({
        where: { id },
        data: {
          lastSyncAt: new Date(),
          lastSyncStatus: 'failed',
          lastSyncError: error instanceof Error ? error.message : 'Unknown error'
        }
      })
    } catch {
      // Ignore update error
    }

    return NextResponse.json(
      { success: false, error: 'Failed to sync feed' },
      { status: 500 }
    )
  }
}
