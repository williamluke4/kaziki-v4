import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  // Get users for admin impersonation
  const users = user.role === 'admin'
    ? await prisma.user.findMany({
        where: { organisationId: user.organisationId, isActive: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      })
    : []

  return (
    <DashboardClient
      user={{
        id: user.id,
        name: user.name,
        role: user.role,
        permissions: user.permissions as Record<string, boolean>
      }}
      users={users}
    />
  )
}
