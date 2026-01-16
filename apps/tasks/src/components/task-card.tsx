'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Check, Loader2, Clock } from 'lucide-react'

interface TaskCardProps {
  name: string
  assignee?: string
  description?: string
  dueTime?: string
  recurrence?: string
  label?: string
  isCompleted?: boolean
  isOverdue?: boolean
  completedBy?: string
  completedAt?: string
  isCompleting?: boolean
  onComplete: () => void
}

export function TaskCard({
  name,
  assignee,
  description,
  dueTime,
  recurrence,
  label,
  isCompleted = false,
  isOverdue = false,
  completedBy,
  completedAt,
  isCompleting = false,
  onComplete
}: TaskCardProps) {
  const [isAnimating, setIsAnimating] = useState(false)

  const handleClick = () => {
    if (isCompleting || isAnimating) return
    setIsAnimating(true)
    onComplete()
    // Reset animation state after a delay
    setTimeout(() => setIsAnimating(false), 500)
  }

  const showLoading = isCompleting || isAnimating

  // Same card structure for both completed and pending - matching Manage Tasks exactly
  return (
    <Card className={`${isCompleted ? 'opacity-60' : ''} ${isOverdue ? 'border-red-200 bg-red-50' : ''}`}>
      <CardContent className="py-4">
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <h3 className={`font-medium ${isCompleted ? 'text-slate-500' : 'text-slate-900'}`}>
              {name}
            </h3>
            {description && (
              <p className="text-sm text-slate-500 mt-0.5">{description}</p>
            )}

            {/* Show completion info if completed */}
            {isCompleted && completedBy && completedAt && (
              <p className="text-sm text-green-600 mt-1">
                Completed by {completedBy} · {completedAt}
              </p>
            )}

            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-sm text-slate-500">
              {/* Department / Label grouped together */}
              {assignee && (
                <span>
                  {assignee}
                  {label && ` / ${label}`}
                </span>
              )}
              {/* Recurrence */}
              {recurrence && (
                <>
                  {assignee && <span>·</span>}
                  <span>{recurrence}</span>
                </>
              )}
              {/* Time */}
              {dueTime && (
                <>
                  {(assignee || recurrence) && <span>·</span>}
                  <span className="flex items-center">
                    <Clock className="w-3 h-3 mr-0.5" />
                    {dueTime}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Complete button on right - single circle with tick */}
          <button
            onClick={handleClick}
            disabled={showLoading}
            className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isCompleted
                ? 'bg-green-500 text-white cursor-default'
                : showLoading
                ? 'border-2 border-green-500 text-green-500 cursor-wait'
                : 'border-2 border-green-500 hover:bg-green-500 hover:text-white text-green-500 cursor-pointer'
            }`}
            title={isCompleted ? 'Completed' : 'Complete task'}
          >
            {showLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Check className="w-5 h-5" />
            )}
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
