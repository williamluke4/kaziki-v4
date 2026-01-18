'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PinPad } from '@/components/pin-pad'

interface User {
  id: string
  name: string
  isAdmin?: boolean
  email?: string
}

// Helper to get first name
const getFirstName = (fullName: string) => fullName.split(' ')[0]

interface DeviceData {
  organisationId: string
  organisationName: string
  recentUsers: User[]
}

type Step = 'device-check' | 'user-select' | 'pin' | 'user-password' | 'admin-login' | 'org-select' | 'social-login'

interface Organisation {
  id: string
  name: string
}

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('device-check')
  const [deviceData, setDeviceData] = useState<DeviceData | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // Admin login state
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [availableOrgs, setAvailableOrgs] = useState<Organisation[]>([])

  // Social login state
  const [socialEmail, setSocialEmail] = useState('')
  const [socialPassword, setSocialPassword] = useState('')

  // User password state (for admin users selected from tile)
  const [userPassword, setUserPassword] = useState('')

  useEffect(() => {
    // Check if device has org data
    const stored = localStorage.getItem('kaziki-device')
    if (stored) {
      const data = JSON.parse(stored) as DeviceData
      setDeviceData(data)
      fetchUsers(data.organisationId)
      setStep('user-select')
    }
  }, [])

  const fetchUsers = async (organisationId: string) => {
    try {
      const response = await fetch(`/api/users/recent?organisationId=${organisationId}`)
      const data = await response.json()
      if (data.success) {
        setUsers(data.data)
      }
    } catch {
      console.error('Failed to fetch users')
    }
  }

  const handleUserSelect = (user: User) => {
    setSelectedUser(user)
    // Admin users go to password entry, regular users go to PIN entry
    if (user.isAdmin) {
      setStep('user-password')
    } else {
      setStep('pin')
    }
  }

  const handlePinComplete = async (pin: string) => {
    if (!selectedUser) return

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          pin
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Invalid PIN')
        setIsLoading(false)
        return
      }

      // Update recent users in localStorage
      if (deviceData) {
        const recentUsers = [
          { id: selectedUser.id, name: selectedUser.name },
          ...deviceData.recentUsers.filter(u => u.id !== selectedUser.id)
        ].slice(0, 10)

        localStorage.setItem('kaziki-device', JSON.stringify({
          ...deviceData,
          recentUsers
        }))
      }

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmail,
          password: adminPassword
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Login failed')
        setIsLoading(false)
        return
      }

      // Multiple orgs - show picker
      if (data.requiresOrgSelection) {
        setAvailableOrgs(data.organisations)
        setStep('org-select')
        setIsLoading(false)
        return
      }

      // Single org - complete login
      localStorage.setItem('kaziki-device', JSON.stringify({
        organisationId: data.data.organisation.id,
        organisationName: data.data.organisation.name,
        recentUsers: [{ id: data.data.user.id, name: data.data.user.name }]
      }))

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  const handleOrgSelect = async (org: Organisation) => {
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmail,
          password: adminPassword,
          organisationId: org.id
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Login failed')
        setIsLoading(false)
        return
      }

      localStorage.setItem('kaziki-device', JSON.stringify({
        organisationId: data.data.organisation.id,
        organisationName: data.data.organisation.name,
        recentUsers: [{ id: data.data.user.id, name: data.data.user.name }]
      }))

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  const handleSocialLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login-with-social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: socialEmail,
          password: socialPassword
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Login failed')
        setIsLoading(false)
        return
      }

      // Store org info in localStorage for device
      localStorage.setItem('kaziki-device', JSON.stringify({
        organisationId: data.data.organisation.id,
        organisationName: data.data.organisation.name,
        recentUsers: [{ id: data.data.user.id, name: data.data.user.name }]
      }))

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  // Handler for admin user selected from tile (password login)
  const handleUserPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser || !selectedUser.email) return

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: selectedUser.email,
          password: userPassword,
          organisationId: deviceData?.organisationId
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Invalid password')
        setIsLoading(false)
        return
      }

      // Update recent users in localStorage
      if (deviceData) {
        const recentUsers = [
          { id: selectedUser.id, name: selectedUser.name },
          ...deviceData.recentUsers.filter(u => u.id !== selectedUser.id)
        ].slice(0, 10)

        localStorage.setItem('kaziki-device', JSON.stringify({
          ...deviceData,
          recentUsers
        }))
      }

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  const filteredUsers = searchQuery
    ? users.filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : users

  // Device check - no org stored
  if (step === 'device-check') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md text-center">
          <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
          <p className="text-muted-foreground mb-8">To get started, you need to:</p>

          <div className="bg-card rounded-lg border p-8 text-left space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-sm font-medium text-foreground">1</div>
              <p className="text-muted-foreground">Scan your organisation&apos;s QR code</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-sm font-medium text-foreground">2</div>
              <p className="text-muted-foreground">Or use an invite link from your administrator</p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <Button
              variant="outline"
              onClick={() => setStep('admin-login')}
              className="w-full"
            >
              I&apos;m an administrator
            </Button>

            <Button
              variant="outline"
              onClick={() => setStep('social-login')}
              className="w-full"
            >
              Sign in with Kaziki Social
            </Button>
          </div>

          <div className="mt-4 text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-foreground font-medium hover:underline">
              Start free trial
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Social login step
  if (step === 'social-login') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
            <p className="text-muted-foreground">Sign in with your Kaziki Social account</p>
          </div>

          <div className="bg-card rounded-lg border p-8">
            <form onSubmit={handleSocialLogin} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Email</label>
                <Input
                  type="email"
                  value={socialEmail}
                  onChange={(e) => setSocialEmail(e.target.value)}
                  placeholder="Your Kaziki Social email"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Password</label>
                <Input
                  type="password"
                  value={socialPassword}
                  onChange={(e) => setSocialPassword(e.target.value)}
                  placeholder="Your Kaziki Social password"
                  className="mt-1"
                />
              </div>

              {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => {
                setStep('device-check')
                setSocialEmail('')
                setSocialPassword('')
                setError('')
              }}
            >
              Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Admin login
  if (step === 'admin-login') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
            <p className="text-muted-foreground">Administrator login</p>
          </div>

          <div className="bg-card rounded-lg border p-8">
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Email</label>
                <Input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Password</label>
                <Input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="mt-1"
                />
              </div>

              {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Logging in...' : 'Log in'}
              </Button>
            </form>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => setStep('device-check')}
            >
              Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Organisation selection (multi-org admin)
  if (step === 'org-select') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
            <p className="text-muted-foreground">Select organisation</p>
          </div>

          <div className="bg-card rounded-lg border p-6">
            <p className="text-muted-foreground mb-4">You have access to multiple organisations. Which one would you like to log into?</p>

            <div className="space-y-3">
              {availableOrgs.map((org) => (
                <button
                  key={org.id}
                  onClick={() => handleOrgSelect(org)}
                  disabled={isLoading}
                  className="w-full p-4 text-left rounded-lg border hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <span className="font-medium text-foreground">{org.name}</span>
                </button>
              ))}
            </div>

            {error && <p className="text-red-500 dark:text-red-400 text-sm mt-4">{error}</p>}

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => {
                setStep('admin-login')
                setAvailableOrgs([])
              }}
            >
              Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Password entry for admin users selected from tile
  if (step === 'user-password' && selectedUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
          </div>

          <div className="bg-card rounded-lg border p-8">
            <div className="text-center mb-6">
              <p className="text-xl text-muted-foreground">Hi {getFirstName(selectedUser.name)}</p>
            </div>

            <form onSubmit={handleUserPasswordLogin} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Password</label>
                <Input
                  type="password"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1"
                  autoFocus
                />
              </div>

              {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Logging in...' : 'Log in'}
              </Button>
            </form>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => {
                setSelectedUser(null)
                setUserPassword('')
                setStep('user-select')
                setError('')
              }}
            >
              Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // PIN entry
  if (step === 'pin' && selectedUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
          </div>

          <div className="bg-card rounded-lg border p-8">
            <div className="text-center mb-6">
              <p className="text-xl text-muted-foreground">Hi {getFirstName(selectedUser.name)}</p>
            </div>

            <PinPad
              onComplete={handlePinComplete}
              onCancel={() => {
                setSelectedUser(null)
                setStep('user-select')
                setError('')
              }}
              title="Enter your PIN"
              error={error}
            />
          </div>

          {isLoading && (
            <div className="text-center mt-4 text-muted-foreground">
              Logging in...
            </div>
          )}
        </div>
      </div>
    )
  }

  // User selection
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-2xl font-bold mb-1"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
          <p className="text-lg text-foreground">{deviceData?.organisationName}</p>
        </div>

        <div className="bg-card rounded-lg border p-6">
          <p className="text-muted-foreground mb-4">Who&apos;s logging in?</p>

          {/* User tiles */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {filteredUsers.slice(0, 9).map((user) => (
              <button
                key={user.id}
                onClick={() => handleUserSelect(user)}
                className="p-3 text-center rounded-lg border hover:bg-muted transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto mb-2">
                  <span className="text-muted-foreground font-medium">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-foreground truncate block">{user.name}</span>
              </button>
            ))}
          </div>

          {/* Search */}
          <Input
            type="text"
            placeholder="Or type name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <button
            onClick={() => {
              localStorage.removeItem('kaziki-device')
              setDeviceData(null)
              setStep('device-check')
            }}
            className="w-full mt-4 text-sm text-muted-foreground hover:text-foreground"
          >
            Different organisation?
          </button>
        </div>
      </div>
    </div>
  )
}
