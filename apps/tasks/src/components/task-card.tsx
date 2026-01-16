'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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

  // Build metadata line: Housekeeping / Morning Tasks · Daily · 8:00 AM
  const metadataParts: string[] = []

  // Assignee with optional label
  if (assignee) {
    metadataParts.push(label ? `${assignee} / ${label}` : assignee)
  }

  // Recurrence
  if (recurrence) {
    metadataParts.push(recurrence)
  }

  // Completed task card
  if (isCompleted) {
    return (
      <Card className="opacity-60">
        <CardContent className="py-3 px-4 flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-slate-500 line-through">{name}</p>
            {completedBy && completedAt && (
              <p className="text-sm text-slate-400">Completed by {completedBy} · {completedAt}</p>
            )}
          </div>
          {/* Green filled circle on right */}
          <button
            onClick={handleClick}
            className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-green-500 text-white ml-3"
          >
            <Check className="w-5 h-5" />
          </button>
        </CardContent>
      </Card>
    )
  }

  // Pending/Overdue task card
  const showLoading = isCompleting || isAnimating

  // Build the metadata text (without time - that's shown separately with icon)
  const metadataText = metadataParts.join(' · ')

  return (
    <Card className={isOverdue ? 'border-red-200 bg-red-50' : ''}>
      <CardContent className="py-4 px-4 flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {/* Task name with overdue badge */}
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-slate-900">{name}</h3>
            {isOverdue && (
              <Badge variant="destructive" className="text-xs px-1.5 py-0">Overdue</Badge>
            )}
          </div>

          {/* Description - show full text, truncate only if very long */}
          {description && (
            <p className="text-sm text-slate-500 mt-1 line-clamp-3">{description}</p>
          )}

          {/* Metadata line: Department / Label · Recurrence · Time */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap text-sm text-slate-500">
            {metadataText && <span>{metadataText}</span>}

            {/* Time with icon */}
            {dueTime && (
              <>
                {metadataText && <span>·</span>}
                <span className="flex items-center">
                  <Clock className="w-3 h-3 mr-0.5" />
                  {dueTime}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Complete button on right - green outline circle */}
        <button
          onClick={handleClick}
          disabled={showLoading}
          className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            showLoading
              ? 'border-2 border-green-500 text-green-500'
              : 'border-2 border-green-500 hover:bg-green-500 hover:text-white text-green-500'
          }`}
        >
          {showLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Check className="w-5 h-5" />
          )}
        </button>
      </CardContent>
    </Card>
  )
}
