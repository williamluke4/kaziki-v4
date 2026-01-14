import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'

export async function POST() {
  try {
    const session = await getSession()

    if (!session || session.type !== 'user' || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const newToken = uuidv4()

    const organisation = await prisma.organisation.update({
      where: { id: session.organisationId },
      data: { qrToken: newToken }
    })

    return NextResponse.json({
      success: true,
      data: { qrToken: organisation.qrToken }
    })
  } catch (error) {
    console.error('Regenerate QR token error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to regenerate QR token' },
      { status: 500 }
    )
  }
}
