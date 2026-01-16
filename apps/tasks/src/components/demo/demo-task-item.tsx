'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Check, Loader2 } from 'lucide-react'

interface DemoTaskItemProps {
  name: string
  assignee: string
  description?: string
  dueTime?: string
  recurrence?: string
  isCompleted: boolean
  isOverdue: boolean
  completedBy?: string
  completedAt?: string
  onToggle: () => void
}

export function DemoTaskItem({
  name,
  assignee,
  description,
  dueTime,
  recurrence,
  isCompleted,
  isOverdue,
  completedBy,
  completedAt,
  onToggle
}: DemoTaskItemProps) {
  const [isAnimating, setIsAnimating] = useState(false)

  const handleClick = () => {
    setIsAnimating(true)
    setTimeout(() => {
      onToggle()
      setIsAnimating(false)
    }, 300)
  }

  // Build secondary line: Housekeeping · Daily · 8:00 AM
  const secondaryParts: string[] = []
  if (!description) {
    secondaryParts.push(assignee)
  }
  if (recurrence) {
    secondaryParts.push(recurrence)
  }
  if (dueTime && !isCompleted) {
    secondaryParts.push(dueTime)
  }
  const secondaryText = secondaryParts.join(' · ')

  // Completed task card
  if (isCompleted) {
    return (
      <Card className="opacity-60">
        <CardContent className="py-3 px-3 flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-500 line-through">{name}</p>
            <p className="text-xs text-slate-400">Completed by {completedBy} · {completedAt}</p>
          </div>
          {/* Green filled circle on right - smaller */}
          <button
            onClick={handleClick}
            className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-green-500 text-white ml-2"
          >
            <Check className="w-4 h-4" />
          </button>
        </CardContent>
      </Card>
    )
  }

  // Pending/Overdue task card
  return (
    <Card className={isOverdue ? 'border-red-200 bg-red-50' : ''}>
      <CardContent className="py-3 px-3 flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium text-slate-900">{name}</p>
            {isOverdue && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Overdue</Badge>
            )}
          </div>
          {description ? (
            <p className="text-xs text-slate-500 truncate">{description}</p>
          ) : null}
          {secondaryText && (
            <p className="text-xs text-slate-500">{secondaryText}</p>
          )}
        </div>
        {/* Complete button on right - smaller green outline circle */}
        <button
          onClick={handleClick}
          disabled={isAnimating}
          className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors ml-2 ${
            isAnimating
              ? 'border-2 border-green-500 text-green-500'
              : 'border-2 border-green-500 hover:bg-green-500 hover:text-white text-green-500'
          }`}
        >
          {isAnimating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
        </button>
      </CardContent>
    </Card>
  )
}
