import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSuperAdmin } from '@/lib/auth'

export async function GET() {
  try {
    const superAdmin = await getSuperAdmin()

    if (!superAdmin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const organisations = await prisma.organisation.findMany({
      include: {
        _count: {
          select: { users: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: organisations.map((org: { id: string; name: string; _count: { users: number }; billingStatus: string; billingExempt: boolean; trialEndDate: Date; createdAt: Date }) => ({
        id: org.id,
        name: org.name,
        userCount: org._count.users,
        billingStatus: org.billingStatus,
        billingExempt: org.billingExempt,
        trialEndDate: org.trialEndDate,
        createdAt: org.createdAt
      }))
    })
  } catch (error) {
    console.error('Get organisations error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get organisations' },
      { status: 500 }
    )
  }
}
