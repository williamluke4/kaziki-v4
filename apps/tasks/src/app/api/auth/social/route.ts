import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

// Helper to convert Prisma Decimal to number
function toNumber(value: unknown): number {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'toNumber' in value) {
    return (value as { toNumber: () => number }).toNumber()
  }
  return Number(value)
}

export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    // Only admins can access Social
    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Social is only available for admin accounts' },
        { status: 403 }
      )
    }

    // Get organisation's social credit balance
    const creditBalance = toNumber(user.organisation.socialCreditBalance)
    const multiplier = toNumber(user.organisation.socialCreditMultiplier)

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        organisation: {
          id: user.organisation.id,
          name: user.organisation.name,
        },
        social: {
          // Actual balance (internal)
          actualBalance: creditBalance,
          // Displayed balance (actual × multiplier)
          displayedBalance: creditBalance * multiplier,
          multiplier,
        }
      }
    })
  } catch (error) {
    console.error('Social auth error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to authenticate for Social' },
      { status: 500 }
    )
  }
}
