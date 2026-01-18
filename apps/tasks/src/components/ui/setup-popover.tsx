'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { X } from 'lucide-react'

interface SetupPopoverProps {
  id: string
  title: string
  description: string
  children: React.ReactNode
  position?: 'top' | 'bottom' | 'left' | 'right'
  show?: boolean // External control - if false, never shows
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
  const [adjustedStyle, setAdjustedStyle] = useState<React.CSSProperties>({})
  const storageKey = `setup-guide-${id}`
  const containerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  // Calculate position to keep popover within viewport
  const adjustPosition = useCallback(() => {
    if (!popoverRef.current || !containerRef.current) return

    const popoverRect = popoverRef.current.getBoundingClientRect()
    const containerRect = containerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const padding = 16 // Minimum padding from screen edges

    const style: React.CSSProperties = {}

    // Check horizontal overflow
    if (popoverRect.right > viewportWidth - padding) {
      // Tooltip overflows right edge - shift it left
      const overflow = popoverRect.right - (viewportWidth - padding)
      style.transform = `translateX(calc(-50% - ${overflow}px))`
    } else if (popoverRect.left < padding) {
      // Tooltip overflows left edge - shift it right
      const overflow = padding - popoverRect.left
      style.transform = `translateX(calc(-50% + ${overflow}px))`
    }

    // For left/right positions on mobile, switch to bottom
    if ((position === 'left' || position === 'right') && viewportWidth < 640) {
      // On mobile, always use bottom position for left/right tooltips
      style.top = `${containerRect.height + 8}px`
      style.bottom = 'auto'
      style.left = '50%'
      style.right = 'auto'
      style.transform = 'translateX(-50%)'

      // Re-check horizontal overflow for bottom position
      const midpoint = containerRect.left + containerRect.width / 2
      const tooltipHalfWidth = popoverRect.width / 2
      if (midpoint + tooltipHalfWidth > viewportWidth - padding) {
        const overflow = (midpoint + tooltipHalfWidth) - (viewportWidth - padding)
        style.transform = `translateX(calc(-50% - ${overflow}px))`
      } else if (midpoint - tooltipHalfWidth < padding) {
        const overflow = padding - (midpoint - tooltipHalfWidth)
        style.transform = `translateX(calc(-50% + ${overflow}px))`
      }
    }

    setAdjustedStyle(style)
  }, [position])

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

  // Adjust position after popover becomes visible
  useEffect(() => {
    if (isVisible) {
      // Small delay to ensure DOM is rendered
      const timer = setTimeout(adjustPosition, 50)
      window.addEventListener('resize', adjustPosition)
      return () => {
        clearTimeout(timer)
        window.removeEventListener('resize', adjustPosition)
      }
    }
  }, [isVisible, adjustPosition])

  const dismiss = () => {
    localStorage.setItem(storageKey, 'true')
    setIsVisible(false)
  }

  // Get base position classes
  const getPositionClasses = () => {
    // On mobile, prefer bottom for left/right positions
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
    const effectivePosition = (position === 'left' || position === 'right') && isMobile ? 'bottom' : position

    switch (effectivePosition) {
      case 'top':
        return 'bottom-full mb-2 left-1/2 -translate-x-1/2'
      case 'bottom':
        return 'top-full mt-2 left-1/2 -translate-x-1/2'
      case 'left':
        return 'right-full mr-2 top-1/2 -translate-y-1/2'
      case 'right':
        return 'left-full ml-2 top-1/2 -translate-y-1/2'
      default:
        return 'top-full mt-2 left-1/2 -translate-x-1/2'
    }
  }

  const getArrowClasses = () => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
    const effectivePosition = (position === 'left' || position === 'right') && isMobile ? 'bottom' : position

    switch (effectivePosition) {
      case 'top':
        return 'top-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-blue-600'
      case 'bottom':
        return 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-blue-600'
      case 'left':
        return 'left-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-blue-600'
      case 'right':
        return 'right-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-blue-600'
      default:
        return 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-blue-600'
    }
  }

  return (
    <div className="relative inline-block" ref={containerRef}>
      {children}
      {isVisible && (
        <div
          ref={popoverRef}
          className={`absolute z-50 w-[calc(100vw-32px)] sm:w-80 max-w-80 p-3 sm:p-4 bg-blue-600 text-white rounded-lg shadow-xl ${getPositionClasses()}`}
          style={adjustedStyle}
          role="tooltip"
        >
          {/* Arrow */}
          <div
            className={`absolute w-0 h-0 border-8 ${getArrowClasses()}`}
          />

          <button
            onClick={dismiss}
            className="absolute top-2 right-2 p-1 hover:bg-blue-500 dark:hover:bg-blue-600 rounded transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>

          <h3 className="font-semibold mb-1 pr-6 text-sm sm:text-base">{title}</h3>
          <p className="text-xs sm:text-sm text-blue-100 mb-2 sm:mb-3">{description}</p>

          <button
            onClick={dismiss}
            className="text-xs sm:text-sm font-medium underline underline-offset-2 hover:no-underline"
          >
            Got it
          </button>
        </div>
      )}
    </div>
  )
}
