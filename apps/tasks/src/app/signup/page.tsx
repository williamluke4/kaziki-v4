'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type SignupMode = 'choose' | 'email' | 'social'

export default function SignupPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [signupMode, setSignupMode] = useState<SignupMode>('choose')

  const [orgName, setOrgName] = useState('')
  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Real-time org name availability check
  const [orgNameAvailable, setOrgNameAvailable] = useState<boolean | null>(null)
  const [checkingName, setCheckingName] = useState(false)

  // Social login state
  const [socialEmail, setSocialEmail] = useState('')
  const [socialPassword, setSocialPassword] = useState('')

  const handleSocialLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!socialEmail || !socialPassword) {
      setError('Please enter your Social email and password')
      return
    }

    setIsLoading(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login-with-social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: socialEmail, password: socialPassword }),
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

  useEffect(() => {
    if (!orgName || orgName.length < 2) {
      setOrgNameAvailable(null)
      return
    }

    setCheckingName(true)
    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/organisations/check-name?name=${encodeURIComponent(orgName)}`)
        const data = await res.json()
        setOrgNameAvailable(data.available)
      } catch {
        setOrgNameAvailable(null)
      } finally {
        setCheckingName(false)
      }
    }, 500)

    return () => clearTimeout(timeout)
  }, [orgName])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!orgName || !userName || !email || !password) {
      setError('All fields are required')
      return
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (orgNameAvailable === false) {
      setError('Please choose a different organisation name')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organisationName: orgName,
          userName,
          email,
          password,
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Signup failed')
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

  // Choose mode - two options
  if (signupMode === 'choose') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
            <p className="text-muted-foreground">Get started with Kaziki</p>
          </div>

          <div className="bg-card rounded-lg border p-8 space-y-4">
            <Button
              onClick={() => setSignupMode('social')}
              className="w-full"
              size="lg"
            >
              Sign in with Kaziki Social
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => setSignupMode('email')}
              className="w-full"
              size="lg"
            >
              Create a new account
            </Button>

            <p className="text-xs text-center text-muted-foreground mt-4">
              14-day free trial • No credit card required
            </p>
          </div>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="text-foreground font-medium hover:underline">
              Log in
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Social login mode
  if (signupMode === 'social') {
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
                <Label htmlFor="socialEmail">Email</Label>
                <Input
                  id="socialEmail"
                  type="email"
                  value={socialEmail}
                  onChange={(e) => setSocialEmail(e.target.value)}
                  placeholder="Your Kaziki Social email"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="socialPassword">Password</Label>
                <Input
                  id="socialPassword"
                  type="password"
                  value={socialPassword}
                  onChange={(e) => setSocialPassword(e.target.value)}
                  placeholder="Your Kaziki Social password"
                  className="mt-1"
                />
              </div>

              {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

              <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                {isLoading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => {
                setSignupMode('choose')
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

  // Email signup mode
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-2xl font-bold mb-2"><span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-accent">Tasks</span></div>
          <p className="text-muted-foreground">Start your 14-day free trial</p>
        </div>

        <div className="bg-card rounded-lg border p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="orgName">Organisation name</Label>
              <div className="relative mt-1">
                <Input
                  id="orgName"
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g., Sunset Lodge"
                  className={orgNameAvailable === false ? 'border-red-500 pr-10' : orgNameAvailable === true ? 'border-green-500 pr-10' : ''}
                />
                {orgName.length >= 2 && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {checkingName ? (
                      <div className="w-4 h-4 border-2 border-muted-foreground border-t-foreground rounded-full animate-spin" />
                    ) : orgNameAvailable === true ? (
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : orgNameAvailable === false ? (
                      <svg className="w-5 h-5 text-red-500 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    ) : null}
                  </div>
                )}
              </div>
              {orgNameAvailable === false && (
                <p className="text-red-500 dark:text-red-400 text-sm mt-1">This name is already taken</p>
              )}
              {orgNameAvailable === true && (
                <p className="text-green-600 dark:text-green-400 text-sm mt-1">Available</p>
              )}
            </div>

            <div>
              <Label htmlFor="userName">Your name</Label>
              <Input
                id="userName"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g., John"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                className="mt-1"
              />
            </div>

            {error && (
              <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <Button
            variant="ghost"
            className="w-full mt-4"
            onClick={() => {
              setSignupMode('choose')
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
