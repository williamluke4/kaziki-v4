'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface PinPadProps {
  onComplete: (pin: string) => void
  onCancel?: () => void
  confirmMode?: boolean
  title?: string
  subtitle?: string
  error?: string
}

export function PinPad({
  onComplete,
  onCancel,
  confirmMode = false,
  title = 'Enter your PIN',
  subtitle,
  error
}: PinPadProps) {
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [isConfirming, setIsConfirming] = useState(false)
  const [localError, setLocalError] = useState('')

  const maxLength = 4
  const minLength = 4

  const currentPin = isConfirming ? confirmPin : pin
  const setCurrentPin = isConfirming ? setConfirmPin : setPin

  const handleNumber = (num: string) => {
    if (currentPin.length < maxLength) {
      setCurrentPin(currentPin + num)
      setLocalError('')
    }
  }

  const handleBackspace = () => {
    setCurrentPin(currentPin.slice(0, -1))
    setLocalError('')
  }

  const handleSubmit = () => {
    if (currentPin.length < minLength) {
      setLocalError(`PIN must be at least ${minLength} digits`)
      return
    }

    if (confirmMode && !isConfirming) {
      setIsConfirming(true)
      return
    }

    if (confirmMode && isConfirming) {
      if (pin !== confirmPin) {
        setLocalError('PINs do not match')
        setConfirmPin('')
        return
      }
    }

    onComplete(pin)
  }

  const displayTitle = isConfirming ? 'Confirm your PIN' : title
  const displaySubtitle = isConfirming ? 'Enter the same PIN again' : subtitle
  const displayError = error || localError

  return (
    <div className="flex flex-col items-center">
      <h2 className="text-xl font-semibold text-foreground mb-2">{displayTitle}</h2>
      {displaySubtitle && (
        <p className="text-muted-foreground mb-6">{displaySubtitle}</p>
      )}

      {/* PIN dots */}
      <div className="flex gap-3 mb-6">
        {Array.from({ length: maxLength }).map((_, i) => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full border-2 ${
              i < currentPin.length
                ? 'bg-slate-900 border-slate-900'
                : 'border-slate-300'
            }`}
          />
        ))}
      </div>

      {displayError && (
        <p className="text-red-500 dark:text-red-400 text-sm mb-4">{displayError}</p>
      )}

      {/* Number pad */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <Button
            key={num}
            variant="outline"
            size="lg"
            className="w-16 h-16 text-2xl font-medium"
            onClick={() => handleNumber(num.toString())}
          >
            {num}
          </Button>
        ))}
        <div /> {/* Empty cell */}
        <Button
          variant="outline"
          size="lg"
          className="w-16 h-16 text-2xl font-medium"
          onClick={() => handleNumber('0')}
        >
          0
        </Button>
        <Button
          variant="ghost"
          size="lg"
          className="w-16 h-16"
          onClick={handleBackspace}
          disabled={currentPin.length === 0}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
          </svg>
        </Button>
      </div>

      {/* Submit button */}
      <Button
        size="lg"
        className="w-full max-w-[224px]"
        onClick={handleSubmit}
        disabled={currentPin.length < minLength}
      >
        {confirmMode && !isConfirming ? 'Next' : 'Continue'}
      </Button>

      {onCancel && (
        <Button
          variant="ghost"
          className="mt-4"
          onClick={onCancel}
        >
          Cancel
        </Button>
      )}
    </div>
  )
}
