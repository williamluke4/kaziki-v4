'use client'

import { useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Building2, CreditCard, QrCode, Sparkles, CheckCircle, Clock, Palette } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'

interface Organisation {
  id: string
  name: string
  timezone: string
  qrToken: string
  billingStatus: string
  trialEndDate: string
}

interface SocialCredits {
  actualBalance: number
  displayedBalance: number
  multiplier: number
}

export default function SettingsPage() {
  const [org, setOrg] = useState<Organisation | null>(null)
  const [socialCredits, setSocialCredits] = useState<SocialCredits | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchOrg()
    fetchSocialCredits()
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

  const fetchSocialCredits = async () => {
    try {
      const response = await fetch('/api/social/credits')
      const data = await response.json()
      if (data.success) {
        setSocialCredits(data.data)
      }
    } catch (err) {
      // Social credits may not be available for non-admins, that's OK
      console.error('Failed to fetch social credits:', err)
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

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>
  }

  if (!org) {
    return <div className="text-center py-12 text-muted-foreground">Failed to load settings</div>
  }

  // Use org-specific join URL so new team members can set up this device for the org
  const joinUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/join/${org.qrToken}`

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Settings</h1>
        <p className="text-muted-foreground">Manage your organisation settings</p>
      </div>

      {message && (
        <div className="p-3 bg-green-500/10 text-green-600 dark:text-green-400 dark:text-green-400 rounded-lg text-sm">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="rounded-xl border shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-white flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle className="text-lg">Organisation</CardTitle>
            </div>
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

        <Card className="rounded-xl border shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-white flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <CardTitle className="text-lg">Billing</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm">
                <span className="font-medium">Status:</span>{' '}
                <span className="capitalize">{org.billingStatus}</span>
              </p>
              {org.billingStatus === 'trial' && (
                <p className="text-sm text-muted-foreground">
                  Trial ends: {new Date(org.trialEndDate).toLocaleDateString()}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="rounded-xl border shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-white flex items-center justify-center">
                <Palette className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <CardTitle className="text-lg">Appearance</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Theme</p>
                <p className="text-sm text-muted-foreground">Choose light, dark, or system theme</p>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>

        {/* Kaziki Account - Unified view */}
        <Card className="lg:col-span-2 rounded-xl border shadow-sm bg-gradient-to-br from-secondary to-background">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-lg">Your Kaziki Account</CardTitle>
                <p className="text-sm text-muted-foreground">Manage your products</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Kaziki Tasks */}
              <div className="p-4 bg-card rounded-xl border">
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-semibold text-foreground">Kaziki</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400 dark:text-accent">Tasks</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  {org?.billingStatus === 'active' ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />
                      <span className="text-green-600 dark:text-green-400 dark:text-green-400">Active subscription</span>
                    </>
                  ) : org?.billingStatus === 'trial' ? (
                    <>
                      <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                      <span className="text-amber-600 dark:text-amber-400">
                        Trial ends {new Date(org.trialEndDate).toLocaleDateString()}
                      </span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground capitalize">{org?.billingStatus}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Kaziki Social */}
              <div className="p-4 bg-card rounded-xl border">
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-semibold text-foreground">Kaziki</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 dark:text-purple-400">Social</span>
                </div>
                {socialCredits ? (
                  <div className="space-y-2">
                    <p className="text-2xl font-bold text-foreground">
                      ${socialCredits.displayedBalance.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">credits available</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Credits available for admins</p>
                )}
              </div>
            </div>

            {/* Unified subscription teaser */}
            <div className="mt-4 p-3 bg-primary/10 rounded-lg border border-primary/20">
              <p className="text-sm text-primary flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Unified subscription coming soon
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 rounded-xl border shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-white flex items-center justify-center">
                <QrCode className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <CardTitle className="text-lg">Team Access</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Share this QR code or link with your team to set up their device for {org.name}.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="p-4 bg-white border rounded-xl">
                <QRCodeSVG value={joinUrl} size={140} />
              </div>
              <div className="flex-1 space-y-3">
                <div className="p-4 bg-muted rounded-xl">
                  <p className="text-sm font-mono break-all">{joinUrl}</p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => navigator.clipboard.writeText(joinUrl)}
                >
                  Copy link
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
