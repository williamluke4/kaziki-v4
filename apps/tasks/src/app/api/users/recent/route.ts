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
        isActive: true,
        // Only include users who have set up their credentials (not pending)
        OR: [
          { pinHash: { not: null } },
          { passwordHash: { not: null } }
        ]
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        passwordHash: true
      },
      orderBy: { name: 'asc' },
      take: 20
    })

    // Map users to include isAdmin flag and remove sensitive data
    const mappedUsers = users.map(user => {
      const isAdmin = user.role === 'admin' && user.passwordHash !== null
      return {
        id: user.id,
        name: user.name,
        isAdmin,
        // Only include email for admin users (needed for password login)
        email: isAdmin ? user.email : undefined
      }
    })

    return NextResponse.json({
      success: true,
      data: mappedUsers
    })
  } catch (error) {
    console.error('Get recent users error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get users' },
      { status: 500 }
    )
  }
}
