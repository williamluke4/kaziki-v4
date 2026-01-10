import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const organisationId = request.nextUrl.searchParams.get('organisationId')

    if (!organisationId) {
      return NextResponse.json(
        { success: false, error: 'Organisation ID required' },
        { status: 400 }
      )
    }

    const users = await prisma.user.findMany({
      where: {
        organisationId,
        isActive: true
      },
      select: {
        id: true,
        name: true
      },
      orderBy: { name: 'asc' },
      take: 20
    })

    return NextResponse.json({
      success: true,
      data: users
    })
  } catch (error) {
    console.error('Get recent users error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get users' },
      { status: 500 }
    )
  }
}
