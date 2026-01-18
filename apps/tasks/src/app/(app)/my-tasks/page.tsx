import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { MyTasksClient } from './my-tasks-client'
import { Permissions } from '@/lib/types'

export default async function MyTasksPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  const permissions = user.permissions as unknown as Permissions
  const canManageTasks = user.role === 'admin' || permissions?.canManageTasks

  // Get departments with labels (for edit modal)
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

  // Get users for edit modal (only if user can manage tasks)
  const usersData = canManageTasks
    ? await prisma.user.findMany({
        where: {
          organisationId: user.organisationId,
          isActive: true
        },
        select: {
          id: true,
          name: true,
          departments: {
            select: {
              department: {
                select: { id: true, name: true }
              }
            }
          }
        },
        orderBy: { name: 'asc' }
      })
    : []

  const users = usersData.map(u => ({
    id: u.id,
    name: u.name,
    departments: u.departments.map(d => d.department)
  }))

  return (
    <MyTasksClient
      user={{
        id: user.id,
        name: user.name,
        role: user.role,
        permissions: user.permissions as Record<string, boolean>
      }}
      departments={departments}
      routines={routines}
      users={users}
    />
  )
}
