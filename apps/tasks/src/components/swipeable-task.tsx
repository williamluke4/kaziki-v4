'use client'

import { useState, useRef } from 'react'
import { useSwipeable } from 'react-swipeable'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Check } from 'lucide-react'

interface SwipeableTaskProps {
  name: string
  assignee: string
  dueTime?: string
  isOverdue?: boolean
  isCompleting: boolean
  onComplete: () => void
}

export function SwipeableTask({
  name,
  assignee,
  dueTime,
  isOverdue,
  isCompleting,
  onComplete
}: SwipeableTaskProps) {
  const [swipeOffset, setSwipeOffset] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const SWIPE_THRESHOLD = 80 // pixels to trigger completion

  const handlers = useSwipeable({
    onSwiping: (e) => {
      if (e.dir === 'Right') {
        const offset = Math.min(e.deltaX, 120)
        setSwipeOffset(offset)
        setIsRevealed(offset > SWIPE_THRESHOLD)
      }
    },
    onSwipedRight: (e) => {
      if (e.deltaX > SWIPE_THRESHOLD) {
        onComplete()
      }
      // Reset after animation
      setTimeout(() => {
        setSwipeOffset(0)
        setIsRevealed(false)
      }, 200)
    },
    onTouchEndOrOnMouseUp: () => {
      if (swipeOffset < SWIPE_THRESHOLD) {
        setSwipeOffset(0)
        setIsRevealed(false)
      }
    },
    trackMouse: false,
    trackTouch: true,
    preventScrollOnSwipe: true,
    delta: 10
  })

  return (
    <div ref={containerRef} className="relative overflow-hidden rounded-lg">
      {/* Green background that reveals on swipe */}
      <div
        className={`absolute inset-y-0 left-0 flex items-center pl-4 transition-colors ${
          isRevealed ? 'bg-green-500' : 'bg-green-400'
        }`}
        style={{ width: Math.max(swipeOffset, 0) }}
      >
        <Check className={`w-6 h-6 text-white transition-transform ${isRevealed ? 'scale-110' : ''}`} />
      </div>

      {/* Main card */}
      <div
        {...handlers}
        style={{ transform: `translateX(${swipeOffset}px)` }}
        className="transition-transform duration-200 ease-out"
      >
        <Card className={isOverdue ? 'border-red-200 bg-red-50' : ''}>
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Tap to complete button */}
              <button
                onClick={onComplete}
                disabled={isCompleting}
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                  isOverdue
                    ? 'border-red-400 hover:bg-red-100'
                    : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {isCompleting && (
                  <div className={`w-3 h-3 rounded-full border-2 border-t-transparent animate-spin ${
                    isOverdue ? 'border-red-400' : 'border-slate-400'
                  }`} />
                )}
              </button>
              <div>
                <p className="font-medium text-slate-900">{name}</p>
                <p className="text-sm text-slate-500">{assignee}</p>
              </div>
            </div>
            {isOverdue ? (
              <Badge variant="destructive">Overdue</Badge>
            ) : dueTime ? (
              <Badge variant="outline">{dueTime}</Badge>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
