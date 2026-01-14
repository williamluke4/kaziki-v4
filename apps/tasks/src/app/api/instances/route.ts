import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const dateStr = request.nextUrl.searchParams.get('date')
    const date = dateStr ? new Date(dateStr) : new Date()

    const instances = await prisma.taskInstance.findMany({
      where: {
        task: {
          organisationId: session.organisationId,
          routine: { isActive: true },
          isActive: true
        },
        dueDate: {
          gte: startOfDay(date),
          lte: endOfDay(date)
        }
      },
      include: {
        task: {
          include: {
            routine: { select: { id: true, name: true } },
            assignedDepartment: { select: { id: true, name: true } },
            assignedUser: { select: { id: true, name: true } },
            label: { select: { id: true, name: true } }
          }
        },
        completedByUser: { select: { id: true, name: true } }
      },
      orderBy: { dueDate: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: instances
    })
  } catch (error) {
    console.error('Get instances error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get instances' },
      { status: 500 }
    )
  }
}
