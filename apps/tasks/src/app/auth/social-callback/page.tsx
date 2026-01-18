'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

function SocialCallbackContent() {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function handleSocialLogin() {
      try {
        // Call the API to validate the cross-app token and log in
        const response = await fetch('/api/auth/social-callback', { credentials: 'include' })
        const data = await response.json()

        if (!data.success) {
          setError(data.error || 'Failed to authenticate from Social')
          setStatus('error')
          return
        }

        // Store device info for future logins
        if (data.data?.organisation && data.data?.user) {
          const existingDevice = localStorage.getItem('kaziki-device')
          const deviceData = existingDevice ? JSON.parse(existingDevice) : {}

          deviceData.organisationId = data.data.organisation.id
          deviceData.organisationName = data.data.organisation.name
          deviceData.recentUsers = deviceData.recentUsers || []

          // Add user to recent users if not already there
          const userExists = deviceData.recentUsers.some(
            (u: { id: string }) => u.id === data.data.user.id
          )
          if (!userExists) {
            deviceData.recentUsers.unshift({
              id: data.data.user.id,
              name: data.data.user.name,
            })
          }

          localStorage.setItem('kaziki-device', JSON.stringify(deviceData))
        }

        setStatus('success')
        router.push('/dashboard')
      } catch (err) {
        console.error('Social callback error:', err)
        setError('Something went wrong')
        setStatus('error')
      }
    }

    handleSocialLogin()
  }, [router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Signing you in from Kaziki Social...</p>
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
            <Link
              href="/login"
              className="block w-full px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 text-center"
            >
              Sign in manually
            </Link>
            <a
              href="https://social.kaziki.app/dashboard"
              className="block w-full px-4 py-2 border text-foreground rounded-lg hover:bg-muted text-center"
            >
              Back to Kaziki Social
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

export default function SocialCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SocialCallbackContent />
    </Suspense>
  )
}
