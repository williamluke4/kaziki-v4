'use client'

import { useEffect, use } from 'react'
import { useRouter } from 'next/navigation'

export default function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const router = useRouter()

  useEffect(() => {
    setupDevice()
  }, [token])

  const setupDevice = async () => {
    try {
      const response = await fetch(`/api/org/by-token/${token}`)
      const data = await response.json()

      if (data.success) {
        // Store org in localStorage
        localStorage.setItem('kaziki-device', JSON.stringify({
          organisationId: data.data.id,
          organisationName: data.data.name,
          recentUsers: []
        }))

        // Redirect to login
        router.push('/login')
      } else {
        router.push('/login')
      }
    } catch {
      router.push('/login')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-slate-500">Setting up device...</div>
    </div>
  )
}
