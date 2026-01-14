import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const eventTypes = await prisma.eventType.findMany({
      where: { organisationId: user.organisationId },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: eventTypes
    })
  } catch (error) {
    console.error('Get event types error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get event types' },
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
    const { name, color, icon } = body

    if (!name || !color) {
      return NextResponse.json(
        { success: false, error: 'Name and color are required' },
        { status: 400 }
      )
    }

    const eventType = await prisma.eventType.create({
      data: {
        name,
        color,
        icon: icon || null,
        organisationId: user.organisationId
      }
    })

    return NextResponse.json({
      success: true,
      data: eventType
    })
  } catch (error) {
    console.error('Create event type error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create event type' },
      { status: 500 }
    )
  }
}
