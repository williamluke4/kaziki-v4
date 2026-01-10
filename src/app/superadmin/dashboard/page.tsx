'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface Organisation {
  id: string
  name: string
  userCount: number
  billingStatus: 'trial' | 'active' | 'past_due' | 'suspended'
  billingExempt: boolean
  trialEndDate: string
  createdAt: string
}

export default function SuperAdminDashboardPage() {
  const router = useRouter()
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchOrganisations()
  }, [])

  const fetchOrganisations = async () => {
    try {
      const response = await fetch('/api/superadmin/organisations')
      const data = await response.json()

      if (!data.success) {
        router.push('/superadmin')
        return
      }

      setOrganisations(data.data)
    } catch {
      router.push('/superadmin')
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleBillingExempt = async (orgId: string, currentValue: boolean) => {
    try {
      const response = await fetch(`/api/superadmin/organisations/${orgId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billingExempt: !currentValue })
      })

      const data = await response.json()

      if (data.success) {
        setOrganisations(organisations.map(org =>
          org.id === orgId ? { ...org, billingExempt: !currentValue } : org
        ))
      }
    } catch {
      console.error('Failed to toggle billing exempt')
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/superadmin')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="text-white font-bold">Kaziki Super Admin</div>
          <Button variant="ghost" className="text-slate-300" onClick={handleLogout}>
            Log out
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Organisations</h1>
          <p className="text-slate-400">{organisations.length} total</p>
        </div>

        <div className="space-y-4">
          {organisations.map((org) => (
            <Card key={org.id} className="bg-slate-800 border-slate-700">
              <CardContent className="py-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium text-white">{org.name}</h3>
                    <p className="text-sm text-slate-400 mt-1">
                      {org.userCount} user{org.userCount !== 1 ? 's' : ''} ·
                      Created {new Date(org.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={org.billingStatus === 'trial' ? 'secondary' : 'default'}>
                      {org.billingStatus}
                    </Badge>
                    {org.billingExempt && (
                      <Badge variant="outline" className="border-green-500 text-green-500">
                        Exempt
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-slate-300 border-slate-600"
                    onClick={() => handleToggleBillingExempt(org.id, org.billingExempt)}
                  >
                    {org.billingExempt ? 'Remove billing exempt' : 'Make billing exempt'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {organisations.length === 0 && (
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="py-12 text-center">
                <p className="text-slate-400">No organisations yet</p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
