'use client'

import { useState, useEffect } from 'react'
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
import { Menu, LayoutDashboard, ClipboardList, CheckSquare, Calendar, Repeat, Users, Building2, Activity, Settings, LogOut } from 'lucide-react'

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
  const [hasSocialAccount, setHasSocialAccount] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    fetch('/api/auth/linked-apps')
      .then((res) => res.json())
      .then((data) => {
        if (data.hasSocialAccount) {
          setHasSocialAccount(true)
        }
      })
      .catch(() => {
        // Silently fail - don't show switch app option
      })
  }, [])

  // Auto-logout for non-admin users after 10 minutes of inactivity
  useEffect(() => {
    // Only apply to non-admin users (staff)
    if (user.role === 'admin') return

    const INACTIVITY_TIMEOUT = 10 * 60 * 1000 // 10 minutes
    let timeoutId: NodeJS.Timeout

    const logout = async () => {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login?reason=inactivity')
    }

    const resetTimer = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(logout, INACTIVITY_TIMEOUT)
    }

    // Reset timer on any user activity
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']
    events.forEach(event => {
      document.addEventListener(event, resetTimer, { passive: true })
    })

    // Start the timer
    resetTimer()

    return () => {
      clearTimeout(timeoutId)
      events.forEach(event => {
        document.removeEventListener(event, resetTimer)
      })
    }
  }, [user.role, router])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const isAdmin = user.role === 'admin'

  // Icons for nav items
  const navIcons: Record<string, React.ReactNode> = {
    '/dashboard': <LayoutDashboard className="w-5 h-5 mr-3" />,
    '/my-tasks': <ClipboardList className="w-5 h-5 mr-3" />,
    '/tasks': <CheckSquare className="w-5 h-5 mr-3" />,
    '/calendar': <Calendar className="w-5 h-5 mr-3" />,
    '/routines': <Repeat className="w-5 h-5 mr-3" />,
    '/team': <Users className="w-5 h-5 mr-3" />,
    '/departments': <Building2 className="w-5 h-5 mr-3" />,
    '/activity': <Activity className="w-5 h-5 mr-3" />,
    '/settings': <Settings className="w-5 h-5 mr-3" />
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header - matching Social's nav style */}
      <header className="border-b bg-background sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center">
          {/* Left section - hamburger menu */}
          <div className="flex-1 flex justify-start">
          <DropdownMenu modal open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            {menuOpen && (
              <div className="fixed inset-0 bg-black/60 z-40" onClick={() => setMenuOpen(false)} />
            )}
            <DropdownMenuContent align="start" className="w-64 z-50">
              {/* Admin sees Dashboard first */}
              {isAdmin && (
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" className={`cursor-pointer py-3 text-base ${pathname === '/dashboard' ? 'bg-muted' : ''}`}>
                    {navIcons['/dashboard']}
                    Dashboard
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href="/my-tasks" className={`cursor-pointer py-3 text-base font-medium ${pathname === '/my-tasks' ? 'bg-muted' : ''}`}>
                  {navIcons['/my-tasks']}
                  My Tasks
                </Link>
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem asChild>
                  <Link href="/tasks" className={`cursor-pointer py-3 text-base ${pathname === '/tasks' ? 'bg-muted' : ''}`}>
                    {navIcons['/tasks']}
                    Manage Tasks
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href="/calendar" className={`cursor-pointer py-3 text-base ${pathname === '/calendar' ? 'bg-muted' : ''}`}>
                  {navIcons['/calendar']}
                  Calendar
                </Link>
              </DropdownMenuItem>

              {/* Admin-only section */}
              {isAdmin && (
                <>
                  <DropdownMenuSeparator className="my-2" />
                  <div className="px-2 py-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Management</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href="/routines" className={`cursor-pointer py-3 text-base ${pathname === '/routines' ? 'bg-muted' : ''}`}>
                      {navIcons['/routines']}
                      Routines
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/team" className={`cursor-pointer py-3 text-base ${pathname === '/team' ? 'bg-muted' : ''}`}>
                      {navIcons['/team']}
                      Team
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/departments" className={`cursor-pointer py-3 text-base ${pathname === '/departments' ? 'bg-muted' : ''}`}>
                      {navIcons['/departments']}
                      Departments
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/activity" className={`cursor-pointer py-3 text-base ${pathname === '/activity' ? 'bg-muted' : ''}`}>
                      {navIcons['/activity']}
                      Activity
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className={`cursor-pointer py-3 text-base ${pathname === '/settings' ? 'bg-muted' : ''}`}>
                      {navIcons['/settings']}
                      Settings
                    </Link>
                  </DropdownMenuItem>
                </>
              )}

              <DropdownMenuSeparator className="my-2" />
              <DropdownMenuItem
                className="cursor-pointer py-3 text-base text-red-600 dark:text-red-400"
                onClick={handleLogout}
              >
                <LogOut className="w-5 h-5 mr-3" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>

          {/* Center section - Logo */}
          <Link href={isAdmin ? '/dashboard' : '/my-tasks'} className="flex items-center gap-2 text-xl font-bold text-foreground">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-tasks.svg" alt="" className="w-6 h-6 dark:brightness-0 dark:invert -translate-y-0.5" />
            <span>Kaziki<span className="text-blue-600 dark:text-blue-400 dark:text-accent">Tasks</span></span>
          </Link>

          {/* Right section - Account dropdown */}
          <div className="flex-1 flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                  <span className="text-sm font-medium text-accent dark:text-accent">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium">{organisation.name}</p>
                <p className="text-xs text-muted-foreground">
                  {user.name} · {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                </p>
              </div>
              {isAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <div className="px-2 py-1.5">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Switch App</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <a href="/api/auth/switch-to-social" className="cursor-pointer flex items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/logo-social.svg" alt="" className="w-4 h-4 mr-2" />
                      {hasSocialAccount ? 'Kaziki Social' : 'Try Kaziki Social'}
                    </a>
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600 dark:text-red-400"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}
