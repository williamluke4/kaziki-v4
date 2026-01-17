import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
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

  return (
    <DashboardClient
      user={{
        id: user.id,
        name: user.name,
        role: user.role
      }}
    />
  )
}
