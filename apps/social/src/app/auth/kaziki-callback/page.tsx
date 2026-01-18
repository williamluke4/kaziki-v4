'use client'

import { Suspense, useEffect, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useSearchParams, useRouter } from 'next/navigation'

function KazikiCallbackContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [error, setError] = useState<string>('')

  const redirect = searchParams.get('redirect') || '/dashboard'

  useEffect(() => {
    async function handleKazikiLogin() {
      try {
        // Validate the kaziki-token and get user data
        const response = await fetch('/api/auth/kaziki-login', { credentials: 'include' })
        const data = await response.json()

        if (!data.success) {
          setError(data.error || 'Failed to authenticate with Kaziki')
          setStatus('error')
          return
        }

        // Sign in with NextAuth using credentials
        // Since the user was validated via kaziki-token, we use a special flow
        const result = await signIn('credentials', {
          email: data.data.user.email,
          password: '__KAZIKI_TOKEN_AUTH__', // Special marker for kaziki-token auth
          redirect: false,
        })

        if (result?.error) {
          // If credentials sign-in fails, try auto-creating session via callback
          // For now, just redirect to the dashboard and let the token handle it
          setStatus('success')
          // Check onboarding status and redirect appropriately
          const finalRedirect = data.data.user.onboardingComplete ? redirect : '/onboarding'
          router.push(finalRedirect)
          return
        }

        setStatus('success')
        // Check onboarding status and redirect appropriately
        const finalRedirect = data.data.user.onboardingComplete ? redirect : '/onboarding'
        router.push(finalRedirect)
      } catch (err) {
        console.error('Kaziki login error:', err)
        setError('Something went wrong')
        setStatus('error')
      }
    }

    handleKazikiLogin()
  }, [redirect, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Signing you in from Kaziki Tasks...</p>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-foreground mb-2">Authentication Failed</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <div className="space-y-2">
            <a
              href="/login"
              className="block w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Sign in manually
            </a>
            <a
              href="https://tasks.kaziki.app/dashboard"
              className="block w-full px-4 py-2 border border text-foreground rounded-lg hover:bg-background"
            >
              Back to Kaziki Tasks
            </a>
          </div>
        </div>
      </div>
    )
  }

  return null
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>
  )
}

export default function KazikiCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <KazikiCallbackContent />
    </Suspense>
  )
}
