import { NextRequest, NextResponse } from 'next/server'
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

    const organisation = await prisma.organisation.findUnique({
      where: { id: session.organisationId },
      select: {
        id: true,
        name: true,
        timezone: true,
        billingStatus: true,
        billingExempt: true,
        trialStartDate: true,
        trialEndDate: true,
        qrToken: true,
        createdAt: true
      }
    })

    if (!organisation) {
      return NextResponse.json(
        { success: false, error: 'Organisation not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: organisation
    })
  } catch (error) {
    console.error('Get organisation error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get organisation' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user' || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { name, timezone } = body

    const organisation = await prisma.organisation.update({
      where: { id: session.organisationId },
      data: {
        ...(name && { name }),
        ...(timezone && { timezone })
      }
    })

    return NextResponse.json({
      success: true,
      data: organisation
    })
  } catch (error) {
    console.error('Update organisation error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update organisation' },
      { status: 500 }
    )
  }
}
