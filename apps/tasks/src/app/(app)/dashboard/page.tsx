import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { DashboardClient } from './dashboard-client'
import { Permissions } from '@/lib/types'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  const permissions = user.permissions as unknown as Permissions
  const canManageTasks = user.role === 'admin' || permissions?.canManageTasks

  // Get departments with labels (for view-as feature and edit modal)
  const departments = await prisma.department.findMany({
    where: { organisationId: user.organisationId },
    select: {
      id: true,
      name: true,
      labels: {
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      }
    },
    orderBy: { name: 'asc' }
  })

  // Get routines for edit modal (only if user can manage tasks)
  const routines = canManageTasks
    ? await prisma.routine.findMany({
        where: { organisationId: user.organisationId },
        select: { id: true, name: true, isActive: true },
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
      departments={departments}
      routines={routines}
    />
  )
}
