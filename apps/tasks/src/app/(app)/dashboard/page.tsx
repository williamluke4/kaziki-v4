import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  // Non-admins go to My Tasks
  if (user.role !== 'admin') {
    redirect('/my-tasks')
  }

  // Fetch departments and routines for filters
  const [departments, routines] = await Promise.all([
    prisma.department.findMany({
      where: { organisationId: user.organisationId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' }
    }),
    prisma.routine.findMany({
      where: { organisationId: user.organisationId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' }
    })
  ])

  return (
    <DashboardClient
      user={{
        id: user.id,
        name: user.name,
        role: user.role
      }}
      departments={departments}
      routines={routines}
    />
  )
}
