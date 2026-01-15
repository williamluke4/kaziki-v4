import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  // Get setup checklist status and users (for admin impersonation)
  const [departmentCount, inviteCount, routineCount, taskCount, userCount, users] = await Promise.all([
    // Exclude the default "Admin" department from count
    prisma.department.count({ where: { organisationId: user.organisationId, name: { not: 'Admin' } } }),
    prisma.invite.count({ where: { organisationId: user.organisationId, usedAt: { not: null } } }),
    prisma.routine.count({ where: { organisationId: user.organisationId } }),
    prisma.task.count({ where: { organisationId: user.organisationId } }),
    prisma.user.count({ where: { organisationId: user.organisationId, isActive: true } }),
    // Only fetch users if admin
    user.role === 'admin'
      ? prisma.user.findMany({
          where: { organisationId: user.organisationId, isActive: true },
          select: { id: true, name: true },
          orderBy: { name: 'asc' }
        })
      : Promise.resolve([])
  ])

  const checklist = {
    hasDepartment: departmentCount > 0,
    hasInvitedTeamMember: inviteCount > 0,
    hasAddedTeamMember: userCount > 1,  // More than just the admin
    hasRoutine: routineCount > 0,
    hasTask: taskCount > 0
  }

  const isChecklistComplete = Object.values(checklist).every(Boolean)

  return (
    <DashboardClient
      user={{
        id: user.id,
        name: user.name,
        role: user.role,
        permissions: user.permissions as Record<string, boolean>
      }}
      checklist={checklist}
      showChecklist={!isChecklistComplete && user.role === 'admin'}
      users={users}
    />
  )
}
