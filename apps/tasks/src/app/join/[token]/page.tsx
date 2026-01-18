'use client'

import { useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'

export default function JoinPage() {
  const params = useParams<{ token: string }>()
  const token = params?.token ?? ''
  const router = useRouter()

  useEffect(() => {
    if (!token) {
      router.push('/login')
      return
    }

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
        }
        // Always redirect to login after setup attempt
        router.push('/login')
      } catch {
        router.push('/login')
      }
    }

    setupDevice()
  }, [token, router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-muted-foreground">Setting up device...</div>
    </div>
  )
}
