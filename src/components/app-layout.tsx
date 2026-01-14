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

  // Navigation structure: Daily use items, then separator, then org settings (admin only)
  const navItems = [
    // Daily use - available to all users
    { href: '/dashboard', label: 'Dashboard', always: true },
    { href: '/tasks', label: 'Tasks', adminOnly: true },
    { href: '/calendar', label: 'Calendar', always: true },
    // Separator marker
    { separator: true, adminOnly: true },
    // Organization settings - admin only
    { href: '/routines', label: 'Routines', adminOnly: true },
    { href: '/team', label: 'Team', adminOnly: true },
    { href: '/departments', label: 'Departments', adminOnly: true },
    { href: '/activity', label: 'Activity', adminOnly: true },
    { href: '/settings', label: 'Settings', adminOnly: true }
  ]

  const visibleNavItems = navItems.filter(item => {
    if (item.separator) return user.role === 'admin' // Only show separator for admin
    if (item.adminOnly) return user.role === 'admin'
    if (item.always) return true
    return false
  })

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Header - blurred glass effect matching social.kaziki.app */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Hamburger menu - LEFT of logo */}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="top" className="h-auto">
                <SheetHeader>
                  <SheetTitle className="text-left text-2xl font-bold">
                    <span className="text-gray-900">Kaziki</span>
                    <span className="text-blue-600">Tasks</span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-1 pt-4">
                  {visibleNavItems.map((item, index) => (
                    item.separator ? (
                      <hr key={`sep-${index}`} className="my-2 border-slate-200" />
                    ) : (
                      <Link
                        key={item.href}
                        href={item.href!}
                        onClick={() => setMenuOpen(false)}
                        className={`px-4 py-3 rounded-lg text-base ${
                          pathname === item.href
                            ? 'bg-slate-100 text-slate-900 font-medium'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {item.label}
                      </Link>
                    )
                  ))}
                </nav>
              </SheetContent>
            </Sheet>

            {/* Logo - Kaziki (black) + Tasks (blue), no space */}
            <Link href="/dashboard" className="text-2xl font-bold">
              <span className="text-gray-900">Kaziki</span>
              <span className="text-blue-600">Tasks</span>
            </Link>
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
