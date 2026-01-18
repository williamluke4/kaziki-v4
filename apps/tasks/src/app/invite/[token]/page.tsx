'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PinPad } from '@/components/pin-pad'

interface InviteData {
  type?: 'pending_user' | 'invite' | 'existing_user' | 'invite_used' | 'invite_expired'
  userName?: string
  organisation: { id: string; name: string; qrToken?: string }
  role?: string
}

type Step = 'loading' | 'invalid' | 'details' | 'pin' | 'redirect_to_login'

export default function InvitePage() {
  const params = useParams<{ token: string }>()
  const token = params?.token ?? ''
  const router = useRouter()
  const [step, setStep] = useState<Step>('loading')
  const [inviteData, setInviteData] = useState<InviteData | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Invalid invite link')
      setStep('invalid')
      return
    }

    const validateInvite = async () => {
      try {
        const response = await fetch(`/api/invites/validate/${token}`)
        const data = await response.json()

        if (data.success) {
          setInviteData(data.data)

          // Handle different invite types
          switch (data.data.type) {
            case 'pending_user':
              // Admin-created user, skip name step and go to PIN
              if (data.data.userName) {
                setName(data.data.userName)
              }
              setStep('pin')
              break

            case 'existing_user':
            case 'invite_used':
            case 'invite_expired':
              // User already has account or invite is used/expired
              // Store device data so login page shows correct org
              if (data.data.organisation) {
                localStorage.setItem('kaziki-device', JSON.stringify({
                  organisationId: data.data.organisation.id,
                  organisationName: data.data.organisation.name,
                  recentUsers: data.data.userName
                    ? [{ id: '', name: data.data.userName }]
                    : []
                }))
              }
              setStep('redirect_to_login')
              break

            case 'invite':
            default:
              // Standard invite flow - user needs to enter name
              setStep('details')
              break
          }
        } else {
          setError(data.error || 'Invalid invite')
          setStep('invalid')
        }
      } catch {
        setError('Failed to validate invite')
        setStep('invalid')
      }
    }

    validateInvite()
  }, [token])

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Name is required')
      return
    }
    setError('')
    setStep('pin')
  }

  const handlePinComplete = async (pin: string) => {
    setIsSubmitting(true)
    setError('')

    try {
      // For pending users, don't send name (already set by admin)
      const body = inviteData?.type === 'pending_user'
        ? { token, pin }
        : { token, name, pin }

      const response = await fetch('/api/invites/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to accept invite')
        setIsSubmitting(false)
        return
      }

      // Store device data
      localStorage.setItem('kaziki-device', JSON.stringify({
        organisationId: data.data.organisation.id,
        organisationName: data.data.organisation.name,
        recentUsers: [{ id: data.data.user.id, name: data.data.user.name }]
      }))

      router.push('/dashboard')
    } catch {
      setError('Something went wrong')
      setIsSubmitting(false)
    }
  }

  if (step === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Validating invite...</div>
      </div>
    )
  }

  if (step === 'invalid') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md text-center">
          <div className="text-2xl font-bold text-foreground mb-4">Kaziki</div>
          <div className="bg-card rounded-lg border p-8">
            <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>
            <p className="text-muted-foreground mb-6">
              This invite may have expired or already been used.
            </p>
            <Button asChild>
              <Link href="/">Go to homepage</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'redirect_to_login') {
    const isExistingUser = inviteData?.type === 'existing_user'
    const isExpired = inviteData?.type === 'invite_expired'

    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md text-center">
          <div className="text-2xl font-bold text-foreground mb-4">Kaziki</div>
          <div className="bg-card rounded-lg border p-8">
            {isExistingUser ? (
              <>
                <p className="text-foreground font-medium mb-2">
                  Welcome back{inviteData?.userName ? `, ${inviteData.userName}` : ''}!
                </p>
                <p className="text-muted-foreground mb-6">
                  You already have an account with {inviteData?.organisation.name}. Please log in to continue.
                </p>
              </>
            ) : isExpired ? (
              <>
                <p className="text-foreground font-medium mb-2">Invite Expired</p>
                <p className="text-muted-foreground mb-6">
                  This invite link has expired. If you already have an account with {inviteData?.organisation.name}, you can log in below. Otherwise, please request a new invite.
                </p>
              </>
            ) : (
              <>
                <p className="text-foreground font-medium mb-2">Invite Already Used</p>
                <p className="text-muted-foreground mb-6">
                  This invite link has already been used. If you have an account with {inviteData?.organisation.name}, you can log in below.
                </p>
              </>
            )}
            <Button asChild className="w-full">
              <Link href="/login">Go to Login</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'pin') {
    const isPendingUser = inviteData?.type === 'pending_user'

    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold text-foreground mb-2">Kaziki</div>
            {isPendingUser ? (
              <>
                <p className="text-foreground font-medium">Welcome, {name}!</p>
                <p className="text-muted-foreground">Set your PIN to join {inviteData?.organisation.name}</p>
              </>
            ) : (
              <p className="text-muted-foreground">Join {inviteData?.organisation.name}</p>
            )}
          </div>

          <div className="bg-card rounded-lg border p-8">
            <PinPad
              onComplete={handlePinComplete}
              onCancel={isPendingUser ? undefined : () => setStep('details')}
              confirmMode={true}
              title="Create a PIN"
              subtitle="4-6 digits"
              error={error}
            />
          </div>

          {isSubmitting && (
            <div className="text-center mt-4 text-muted-foreground">
              {isPendingUser ? 'Setting up your account...' : 'Creating your account...'}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-2xl font-bold text-foreground mb-2">Kaziki</div>
          <p className="text-muted-foreground">Join {inviteData?.organisation.name}</p>
        </div>

        <div className="bg-card rounded-lg border p-8">
          <form onSubmit={handleDetailsSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Your name</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., John"
                className="mt-1"
              />
            </div>

            {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

            <Button type="submit" className="w-full" size="lg">
              Continue
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
