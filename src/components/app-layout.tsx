'use client'

import { useState } from 'react'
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet'
import { Menu } from 'lucide-react'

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
  const [menuOpen, setMenuOpen] = useState(false)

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
    { href: '/activity', label: 'Activity', permission: 'canViewLogs' },
    { href: '/settings', label: 'Settings', adminOnly: true }
  ]

  const visibleNavItems = navItems.filter(item => {
    if (item.adminOnly) return user.role === 'admin'
    if (item.always) return true
    if (user.role === 'admin') return true
    if (item.permission && user.permissions[item.permission]) return true
    if (item.fallback && user.permissions[item.fallback]) return true
    return false
  })

  // Get current page name from pathname
  const getCurrentPageName = () => {
    const currentItem = navItems.find(item => item.href === pathname)
    return currentItem?.label || 'Kaziki'
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Hamburger menu */}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="top" className="h-auto">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation Menu</SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-1 pt-4">
                  {visibleNavItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`px-4 py-3 rounded-lg text-base ${
                        pathname === item.href
                          ? 'bg-slate-100 text-slate-900 font-medium'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>

            {/* Current page name */}
            <span className="font-bold text-slate-900">
              {getCurrentPageName()}
            </span>
          </div>

          {/* Account dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                  <span className="text-sm font-medium text-slate-600">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium text-slate-900">{organisation.name}</p>
                <p className="text-xs text-slate-500">
                  {user.name} · {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                </p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}
