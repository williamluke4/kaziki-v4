import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser, DEFAULT_PERMISSIONS } from '@/lib/auth'
import { Permissions } from '@/lib/types'
import { addDays } from 'date-fns'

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
    if (!permissions.canManageUsers && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const invites = await prisma.invite.findMany({
      where: {
        organisationId: user.organisationId,
        usedAt: null,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: invites
    })
  } catch (error) {
    console.error('Get invites error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get invites' },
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

    const userPermissions = user.permissions as unknown as Permissions
    if (!userPermissions.canManageUsers && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { role = 'user', departmentIds = [], permissions } = body

    // Validate role
    if (!['manager', 'user'].includes(role)) {
      return NextResponse.json(
        { success: false, error: 'Invalid role' },
        { status: 400 }
      )
    }

    const invite = await prisma.invite.create({
      data: {
        organisationId: user.organisationId,
        role,
        departmentIds,
        permissions: permissions || DEFAULT_PERMISSIONS[role as keyof typeof DEFAULT_PERMISSIONS],
        expiresAt: addDays(new Date(), 7)
      }
    })

    return NextResponse.json({
      success: true,
      data: invite
    })
  } catch (error) {
    console.error('Create invite error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create invite' },
      { status: 500 }
    )
  }
}
