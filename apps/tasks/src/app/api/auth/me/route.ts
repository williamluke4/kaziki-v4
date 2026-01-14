import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          permissions: user.permissions,
          departments: user.departments.map((d: { department: { id: string; name: string } }) => ({
            id: d.department.id,
            name: d.department.name
          }))
        },
        organisation: {
          id: user.organisation.id,
          name: user.organisation.name,
          billingStatus: user.organisation.billingStatus,
          billingExempt: user.organisation.billingExempt
        }
      }
    })
  } catch (error) {
    console.error('Get current user error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get user' },
      { status: 500 }
    )
  }
}
