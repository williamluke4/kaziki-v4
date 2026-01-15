'use client'

import { useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'

interface SetupPopoverProps {
  id: string
  title: string
  description: string
  children: React.ReactNode
  position?: 'top' | 'bottom' | 'left' | 'right'
  show?: boolean // External control - if false, never shows
}

const positionClasses = {
  top: 'bottom-full mb-2 left-1/2 -translate-x-1/2',
  bottom: 'top-full mt-2 left-1/2 -translate-x-1/2',
  left: 'right-full mr-2 top-1/2 -translate-y-1/2',
  right: 'left-full ml-2 top-1/2 -translate-y-1/2'
}

const arrowClasses = {
  top: 'top-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-blue-600',
  bottom: 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-blue-600',
  left: 'left-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-blue-600',
  right: 'right-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-blue-600'
}

export function SetupPopover({
  id,
  title,
  description,
  children,
  position = 'bottom',
  show = true
}: SetupPopoverProps) {
  const [isVisible, setIsVisible] = useState(false)
  const storageKey = `setup-guide-${id}`
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!show) {
      setIsVisible(false)
      return
    }

    const seen = localStorage.getItem(storageKey)
    if (!seen) {
      // Small delay to let the page render first
      const timer = setTimeout(() => setIsVisible(true), 500)
      return () => clearTimeout(timer)
    }
  }, [storageKey, show])

  const dismiss = () => {
    localStorage.setItem(storageKey, 'true')
    setIsVisible(false)
  }

  return (
    <div className="relative inline-block" ref={popoverRef}>
      {children}
      {isVisible && (
        <div
          className={`absolute z-50 w-72 sm:w-80 p-4 bg-blue-600 text-white rounded-lg shadow-xl ${positionClasses[position]}`}
          role="tooltip"
        >
          {/* Arrow */}
          <div
            className={`absolute w-0 h-0 border-8 ${arrowClasses[position]}`}
          />

          <button
            onClick={dismiss}
            className="absolute top-2 right-2 p-1 hover:bg-blue-500 rounded transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>

          <h3 className="font-semibold mb-1 pr-6">{title}</h3>
          <p className="text-sm text-blue-100 mb-3">{description}</p>

          <button
            onClick={dismiss}
            className="text-sm font-medium underline underline-offset-2 hover:no-underline"
          >
            Got it
          </button>
        </div>
      )}
    </div>
  )
}
