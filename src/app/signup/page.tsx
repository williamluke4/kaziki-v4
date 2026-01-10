'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PinPad } from '@/components/pin-pad'

type Step = 'details' | 'pin'

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('details')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const [orgName, setOrgName] = useState('')
  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!orgName || !userName || !email) {
      setError('All fields are required')
      return
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email')
      return
    }

    setStep('pin')
  }

  const handlePinComplete = async (pin: string) => {
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organisationName: orgName,
          userName,
          email,
          pin
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Signup failed')
        setIsLoading(false)
        return
      }

      // Store org info in localStorage for device
      localStorage.setItem('kaziki-device', JSON.stringify({
        organisationId: data.data.organisation.id,
        organisationName: data.data.organisation.name,
        recentUsers: [{ id: data.data.user.id, name: data.data.user.name }]
      }))

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  if (step === 'pin') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold text-slate-900 mb-2">Kaziki</div>
            <p className="text-slate-500">Set up your PIN</p>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-8">
            <PinPad
              onComplete={handlePinComplete}
              onCancel={() => setStep('details')}
              confirmMode={true}
              title="Create a PIN"
              subtitle="4-6 digits"
              error={error}
            />
          </div>

          {isLoading && (
            <div className="text-center mt-4 text-slate-500">
              Creating your account...
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-2xl font-bold text-slate-900 mb-2">Kaziki</div>
          <p className="text-slate-500">Start your 14-day free trial</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-8">
          <form onSubmit={handleDetailsSubmit} className="space-y-4">
            <div>
              <Label htmlFor="orgName">Organisation name</Label>
              <Input
                id="orgName"
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g., Sunset Lodge"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="userName">Your name</Label>
              <Input
                id="userName"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g., John"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1"
              />
            </div>

            {error && (
              <p className="text-red-500 text-sm">{error}</p>
            )}

            <Button type="submit" className="w-full" size="lg">
              Continue
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link href="/login" className="text-slate-900 font-medium hover:underline">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
