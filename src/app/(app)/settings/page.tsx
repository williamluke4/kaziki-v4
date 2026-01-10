'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Organisation {
  id: string
  name: string
  timezone: string
  qrToken: string
  billingStatus: string
  trialEndDate: string
}

export default function SettingsPage() {
  const [org, setOrg] = useState<Organisation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchOrg()
  }, [])

  const fetchOrg = async () => {
    try {
      const response = await fetch('/api/organisation')
      const data = await response.json()
      if (data.success) {
        setOrg(data.data)
        setName(data.data.name)
      }
    } catch (err) {
      console.error('Failed to fetch org:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setMessage('')

    try {
      const response = await fetch('/api/organisation', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      })

      const data = await response.json()

      if (data.success) {
        setOrg(data.data)
        setMessage('Settings saved')
      }
    } catch (err) {
      console.error('Failed to save:', err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleRegenerateQR = async () => {
    if (!confirm('This will invalidate the current QR code. Continue?')) return

    try {
      const response = await fetch('/api/organisation/qr-token/regenerate', {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success && org) {
        setOrg({ ...org, qrToken: data.data.qrToken })
        setMessage('QR code regenerated')
      }
    } catch (err) {
      console.error('Failed to regenerate QR:', err)
    }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  if (!org) {
    return <div className="text-center py-12 text-slate-500">Failed to load settings</div>
  }

  const qrUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/join/${org.qrToken}`

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500">Manage your organisation settings</p>
      </div>

      {message && (
        <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Organisation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="name">Organisation name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save changes'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Device Setup QR Code</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-500">
            Use this QR code or link to set up new devices for your team.
          </p>
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-sm font-mono break-all">{qrUrl}</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => navigator.clipboard.writeText(qrUrl)}
            >
              Copy link
            </Button>
            <Button variant="outline" onClick={handleRegenerateQR}>
              Regenerate
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Billing</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm">
              <span className="font-medium">Status:</span>{' '}
              <span className="capitalize">{org.billingStatus}</span>
            </p>
            {org.billingStatus === 'trial' && (
              <p className="text-sm text-slate-500">
                Trial ends: {new Date(org.trialEndDate).toLocaleDateString()}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
