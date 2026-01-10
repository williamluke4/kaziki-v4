import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const users = await prisma.user.findMany({
      where: {
        organisationId: session.organisationId,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        permissions: true,
        departments: {
          include: {
            department: true
          }
        },
        createdAt: true
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({
      success: true,
      data: users.map((user: { id: string; name: string; email: string | null; role: string; permissions: unknown; departments: { department: { id: string; name: string } }[]; createdAt: Date }) => ({
        ...user,
        departments: user.departments.map((d: { department: { id: string; name: string } }) => ({
          id: d.department.id,
          name: d.department.name
        }))
      }))
    })
  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get users' },
      { status: 500 }
    )
  }
}
