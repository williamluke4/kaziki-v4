'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CheckCircle2, ChevronDown, ChevronUp, Link2 } from 'lucide-react'

interface LinkedSocialUser {
  id: string
  email: string
  name: string
}

export default function SignupPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const [orgName, setOrgName] = useState('')
  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Real-time org name availability check
  const [orgNameAvailable, setOrgNameAvailable] = useState<boolean | null>(null)
  const [checkingName, setCheckingName] = useState(false)

  // Account linking state
  const [linkMode, setLinkMode] = useState(false)
  const [socialEmail, setSocialEmail] = useState('')
  const [socialPassword, setSocialPassword] = useState('')
  const [linkedSocialUser, setLinkedSocialUser] = useState<LinkedSocialUser | null>(null)
  const [verifying, setVerifying] = useState(false)

  const handleVerifySocialAccount = async () => {
    if (!socialEmail || !socialPassword) {
      setError('Please enter your Social email and password')
      return
    }

    setVerifying(true)
    setError('')
    try {
      const response = await fetch('/api/auth/verify-social-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: socialEmail, password: socialPassword }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Invalid credentials')
      }

      setLinkedSocialUser(data.user)
      // Pre-fill the email if not already set
      if (!email) {
        setEmail(data.user.email)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify account')
      setLinkedSocialUser(null)
    } finally {
      setVerifying(false)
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
          // Include linked Social user info if verified
          ...(linkedSocialUser && {
            linkedSocialUserId: linkedSocialUser.id,
          }),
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

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-2xl font-bold text-slate-900 mb-2">Kaziki</div>
          <p className="text-slate-500">Start your 14-day free trial</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-8">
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
                      <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                    ) : orgNameAvailable === true ? (
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : orgNameAvailable === false ? (
                      <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    ) : null}
                  </div>
                )}
              </div>
              {orgNameAvailable === false && (
                <p className="text-red-500 text-sm mt-1">This name is already taken</p>
              )}
              {orgNameAvailable === true && (
                <p className="text-green-600 text-sm mt-1">Available</p>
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

            {/* Link Social Account Section */}
            <div className="border rounded-lg border-slate-200">
              <button
                type="button"
                onClick={() => setLinkMode(!linkMode)}
                className="w-full px-4 py-3 flex items-center justify-between text-sm text-slate-600 hover:bg-slate-50 rounded-lg"
              >
                <span className="flex items-center gap-2">
                  <Link2 className="w-4 h-4" />
                  Already have a Kaziki Social account?
                </span>
                {linkMode ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {linkMode && (
                <div className="px-4 pb-4 space-y-3 border-t border-slate-200">
                  {linkedSocialUser ? (
                    <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="text-green-800 font-medium text-sm">
                          Linked to {linkedSocialUser.name || 'Social account'}
                        </p>
                        <p className="text-green-600 text-xs">{linkedSocialUser.email}</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-slate-500 mt-3">
                        Link your accounts to share credits and manage both from one place.
                      </p>
                      <div>
                        <Label htmlFor="socialEmail" className="text-xs">Social Email</Label>
                        <Input
                          id="socialEmail"
                          type="email"
                          placeholder="Your Social account email"
                          value={socialEmail}
                          onChange={(e) => setSocialEmail(e.target.value)}
                          disabled={verifying}
                          className="mt-1 h-9"
                        />
                      </div>
                      <div>
                        <Label htmlFor="socialPassword" className="text-xs">Social Password</Label>
                        <Input
                          id="socialPassword"
                          type="password"
                          placeholder="Your Social account password"
                          value={socialPassword}
                          onChange={(e) => setSocialPassword(e.target.value)}
                          disabled={verifying}
                          className="mt-1 h-9"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleVerifySocialAccount}
                        disabled={verifying}
                        className="w-full"
                      >
                        {verifying ? 'Verifying...' : 'Verify & Link'}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            {error && (
              <p className="text-red-500 text-sm">{error}</p>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link href="/login" className="text-slate-900 font-medium hover:underline">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
