import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSuperAdmin } from '@/lib/auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const superAdmin = await getSuperAdmin()
    const { id } = await params

    if (!superAdmin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { billingExempt } = body

    const organisation = await prisma.organisation.update({
      where: { id },
      data: {
        ...(billingExempt !== undefined && { billingExempt })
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
