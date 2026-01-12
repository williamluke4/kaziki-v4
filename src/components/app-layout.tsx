'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

interface AppLayoutProps {
  children: React.ReactNode
  user: {
    id: string
    name: string
    role: string
    permissions: Record<string, boolean>
  }
  organisation: {
    id: string
    name: string
  }
}

export function AppLayout({ children, user, organisation }: AppLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', always: true },
    { href: '/routines', label: 'Routines', permission: 'canManageRoutines', fallback: 'canToggleRoutines' },
    { href: '/tasks', label: 'Tasks', permission: 'canManageTasks' },
    { href: '/team', label: 'Team', permission: 'canManageUsers' },
    { href: '/departments', label: 'Departments', permission: 'canManageDepartments' },
    { href: '/calendar', label: 'Calendar', always: true },
    { href: '/activity', label: 'Activity', permission: 'canViewLogs' }
  ]

  const visibleNavItems = navItems.filter(item => {
    if (item.always) return true
    if (user.role === 'admin') return true
    if (item.permission && user.permissions[item.permission]) return true
    if (item.fallback && user.permissions[item.fallback]) return true
    return false
  })

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="font-bold text-slate-900">
              {organisation.name}
            </Link>
            <nav className="hidden md:flex items-center gap-4">
              {visibleNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm ${
                    pathname === item.href
                      ? 'text-slate-900 font-medium'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                  <span className="text-sm font-medium text-slate-600">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="hidden sm:inline text-sm">{user.name}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem className="text-sm text-slate-500">
                {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {user.role === 'admin' && (
                <DropdownMenuItem asChild>
                  <Link href="/settings">Settings</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={handleLogout}>
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile nav */}
        <nav className="md:hidden border-t border-slate-200 px-4 py-2 flex gap-4 overflow-x-auto">
          {visibleNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm whitespace-nowrap ${
                pathname === item.href
                  ? 'text-slate-900 font-medium'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}
