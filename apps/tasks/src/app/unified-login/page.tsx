'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ClipboardCheck, Sparkles } from 'lucide-react'

type Step = 'credentials' | 'app-picker' | 'no-account'

interface AccountStatus {
  hasTasksAccount: boolean
  hasSocialAccount: boolean
  email: string
  tasksUser?: {
    id: string
    name: string
    email: string
    role: string
    organisation: {
      id: string
      name: string
    }
  }
}

function UnifiedLoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [step, setStep] = useState<Step>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [accountStatus, setAccountStatus] = useState<AccountStatus | null>(null)

  // Get app context from URL (e.g., ?app=tasks or ?app=social)
  const appContext = searchParams?.get('app') ?? null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/unified-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Invalid credentials')
        setIsLoading(false)
        return
      }

      setAccountStatus(data)

      // If app context is specified, route directly to that app
      if (appContext === 'tasks' && data.hasTasksAccount) {
        await loginToTasks(data.tasksUser)
        return
      }

      if (appContext === 'social' && data.hasSocialAccount) {
        await loginToSocial()
        return
      }

      // Only Tasks account exists
      if (data.hasTasksAccount && !data.hasSocialAccount) {
        await loginToTasks(data.tasksUser)
        return
      }

      // Only Social account exists
      if (data.hasSocialAccount && !data.hasTasksAccount) {
        await loginToSocial()
        return
      }

      // Both accounts exist, no context - show picker
      if (data.hasTasksAccount && data.hasSocialAccount) {
        setStep('app-picker')
        setIsLoading(false)
        return
      }

      // No account exists (shouldn't happen as unified-check returns 401)
      setStep('no-account')
      setIsLoading(false)
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  const loginToTasks = async (_tasksUser?: AccountStatus['tasksUser']) => {
    // Login to Tasks directly
    const response = await fetch('/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()

    if (data.success) {
      // Store device data
      localStorage.setItem('kaziki-device', JSON.stringify({
        organisationId: data.data.organisation.id,
        organisationName: data.data.organisation.name,
        recentUsers: [{ id: data.data.user.id, name: data.data.user.name }]
      }))
      router.push('/dashboard')
    } else {
      setError(data.error || 'Failed to sign in to Tasks')
      setIsLoading(false)
    }
  }

  const loginToSocial = async () => {
    // Redirect to Social login page with credentials pre-filled via POST
    // We'll use the existing login-with-tasks flow but from unified login
    window.location.href = `https://social.kaziki.app/login?email=${encodeURIComponent(email)}`
  }

  // Step: Credentials entry
  if (step === 'credentials') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-50 p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              Kaziki
            </h1>
            <p className="text-gray-600 mt-2">
              Sign in to your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            {error && (
              <p className="text-red-600 text-sm">{error}</p>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-600">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-blue-600 hover:underline">
              Sign up
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs text-center text-gray-500 mb-4">Or sign in directly to:</p>
            <div className="flex gap-3">
              <Link
                href="/login"
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
              >
                <ClipboardCheck className="w-4 h-4 text-blue-600" />
                Tasks
              </Link>
              <a
                href="https://social.kaziki.app/login"
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
              >
                <Sparkles className="w-4 h-4 text-purple-600" />
                Social
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Step: App picker (both accounts exist)
  if (step === 'app-picker') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-50 p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back!
            </h1>
            <p className="text-gray-600 mt-2">
              Choose which app to open
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => loginToTasks(accountStatus?.tasksUser)}
              className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <ClipboardCheck className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-left">
                <p className="font-medium text-gray-900">Kaziki Tasks</p>
                <p className="text-sm text-gray-500">Task management for your team</p>
              </div>
            </button>

            <button
              onClick={loginToSocial}
              className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-purple-300 hover:bg-purple-50 transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-purple-600" />
              </div>
              <div className="text-left">
                <p className="font-medium text-gray-900">Kaziki Social</p>
                <p className="text-sm text-gray-500">AI-powered social media posts</p>
              </div>
            </button>
          </div>

          <button
            onClick={() => {
              setStep('credentials')
              setAccountStatus(null)
            }}
            className="w-full mt-6 text-sm text-gray-500 hover:text-gray-700"
          >
            Sign in with a different account
          </button>
        </div>
      </div>
    )
  }

  // Step: No account (shouldn't normally reach here)
  if (step === 'no-account') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-50 p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            No account found
          </h1>
          <p className="text-gray-600 mb-6">
            We couldn&apos;t find an account with those credentials.
          </p>
          <div className="space-y-3">
            <Link href="/signup">
              <Button className="w-full">Create a Tasks account</Button>
            </Link>
            <a href="https://social.kaziki.app/signup">
              <Button variant="outline" className="w-full">Create a Social account</Button>
            </a>
          </div>
          <button
            onClick={() => {
              setStep('credentials')
              setAccountStatus(null)
              setError('')
            }}
            className="mt-4 text-sm text-gray-500 hover:text-gray-700"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  return null
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-50">
      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export default function UnifiedLoginPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <UnifiedLoginContent />
    </Suspense>
  )
}
