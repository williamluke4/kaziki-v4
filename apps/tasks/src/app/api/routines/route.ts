import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, getCurrentUser } from '@/lib/auth'
import { Permissions } from '@/lib/types'

export async function GET() {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const routines = await prisma.routine.findMany({
      where: { organisationId: session.organisationId },
      include: {
        _count: {
          select: { tasks: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: routines.map((routine: { id: string; name: string; isActive: boolean; isSystemLocked: boolean; _count: { tasks: number } }) => ({
        id: routine.id,
        name: routine.name,
        isActive: routine.isActive,
        isSystemLocked: routine.isSystemLocked,
        taskCount: routine._count.tasks
      }))
    })
  } catch (error) {
    console.error('Get routines error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get routines' },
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
    if (!permissions.canManageRoutines && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Permission denied' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, isActive = false } = body

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Name is required' },
        { status: 400 }
      )
    }

    const routine = await prisma.routine.create({
      data: {
        name,
        isActive,
        organisationId: user.organisationId
      }
    })

    return NextResponse.json({
      success: true,
      data: routine
    })
  } catch (error) {
    console.error('Create routine error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create routine' },
      { status: 500 }
    )
  }
}
