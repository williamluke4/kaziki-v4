import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  // Get setup checklist status
  const [departmentCount, inviteCount, routineCount, taskCount] = await Promise.all([
    prisma.department.count({ where: { organisationId: user.organisationId } }),
    prisma.invite.count({ where: { organisationId: user.organisationId, usedAt: { not: null } } }),
    prisma.routine.count({ where: { organisationId: user.organisationId } }),
    prisma.task.count({ where: { organisationId: user.organisationId } })
  ])

  const checklist = {
    hasDepartment: departmentCount > 0,
    hasInvitedTeamMember: inviteCount > 0,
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
    />
  )
}
