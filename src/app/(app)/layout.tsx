import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { AppLayout } from '@/components/app-layout'

export default async function AuthenticatedLayout({
  children
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <AppLayout
      user={{
        id: user.id,
        name: user.name,
        role: user.role,
        permissions: user.permissions as Record<string, boolean>
      }}
      organisation={{
        id: user.organisation.id,
        name: user.organisation.name
      }}
    >
      {children}
    </AppLayout>
  )
}
