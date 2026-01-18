'use client'

import { Suspense, useEffect, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

function UnifiedCallbackContent() {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function handleUnifiedLogin() {
      try {
        // Validate the unified cross-app token and get user data
        const response = await fetch('/api/auth/unified-login')
        const data = await response.json()

        if (!data.success) {
          setError(data.error || 'Failed to authenticate')
          setStatus('error')
          return
        }

        // Sign in with NextAuth using the unified token auth marker
        const result = await signIn('credentials', {
          email: data.user.email,
          password: '__UNIFIED_TOKEN_AUTH__',
          redirect: false,
        })

        if (result?.error) {
          // If sign-in failed, redirect to login page
          setError('Session creation failed')
          setStatus('error')
          return
        }

        setStatus('success')
        // Redirect based on onboarding status
        const finalRedirect = data.user.onboardingComplete ? '/dashboard' : '/onboarding'
        router.push(finalRedirect)
      } catch (err) {
        console.error('Unified login error:', err)
        setError('Something went wrong')
        setStatus('error')
      }
    }

    handleUnifiedLogin()
  }, [router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Signing you in...</p>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-foreground mb-2">Authentication Failed</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <div className="space-y-2">
            <a
              href="/login"
              className="block w-full px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800"
            >
              Sign in manually
            </a>
            <a
              href="https://kaziki.app/unified-login"
              className="block w-full px-4 py-2 border border text-foreground rounded-lg hover:bg-background"
            >
              Back to Unified Login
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

export default function UnifiedCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <UnifiedCallbackContent />
    </Suspense>
  )
}
