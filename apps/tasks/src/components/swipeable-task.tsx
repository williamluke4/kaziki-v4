'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useSwipeable } from 'react-swipeable'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Check, ChevronRight } from 'lucide-react'

interface SwipeableTaskProps {
  name: string
  assignee: string
  description?: string
  dueTime?: string
  link?: string
  isOverdue?: boolean
  isCompleting: boolean
  onComplete: () => void
}

export function SwipeableTask({
  name,
  assignee,
  description,
  dueTime,
  link,
  isOverdue,
  isCompleting,
  onComplete
}: SwipeableTaskProps) {
  const router = useRouter()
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
          isRevealed ? 'bg-green-500 dark:bg-green-600' : 'bg-green-400 dark:bg-green-700'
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
        <Card className={`${isOverdue ? 'border-red-200 bg-red-50' : ''} ${link ? 'cursor-pointer hover:bg-background transition-colors' : ''}`}>
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {/* Tap to complete button */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onComplete()
                }}
                disabled={isCompleting}
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors flex-shrink-0 ${
                  isOverdue
                    ? 'border-red-400 dark:border-red-500 hover:bg-red-100 dark:hover:bg-red-900/30'
                    : 'border-border hover:bg-muted'
                }`}
              >
                {isCompleting && (
                  <div className={`w-3 h-3 rounded-full border-2 border-t-transparent animate-spin ${
                    isOverdue ? 'border-red-400 dark:border-red-500' : 'border-muted-foreground'
                  }`} />
                )}
              </button>
              <div
                className={`min-w-0 flex-1 ${link ? 'cursor-pointer' : ''}`}
                onClick={() => link && router.push(link)}
              >
                <p className="font-medium text-foreground">{name}</p>
                {description ? (
                  <p className="text-sm text-muted-foreground truncate">{description}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">{assignee}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {isOverdue ? (
                <Badge variant="destructive">Overdue</Badge>
              ) : dueTime ? (
                <Badge variant="outline">{dueTime}</Badge>
              ) : null}
              {link && (
                <ChevronRight className="w-5 h-5 text-slate-400" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
