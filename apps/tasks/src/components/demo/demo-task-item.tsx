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

  // Build secondary line: Housekeeping · Daily
  const secondaryParts: string[] = []
  if (!description) {
    secondaryParts.push(assignee)
  }
  if (recurrence) {
    secondaryParts.push(recurrence)
  }
  const secondaryText = secondaryParts.join(' · ')

  // Completed task card
  if (isCompleted) {
    return (
      <Card className="opacity-60">
        <CardContent className="py-2.5 px-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-muted-foreground">{name}</p>
            <p className="text-[10px] text-green-600 dark:text-green-400">Completed by {completedBy} · {completedAt}</p>
          </div>
          {/* Green filled circle on right */}
          <button
            onClick={handleClick}
            className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center bg-green-500 dark:bg-green-600 text-white"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </CardContent>
      </Card>
    )
  }

  // Pending/Overdue task card
  return (
    <Card className={isOverdue ? 'border-red-200 bg-red-50' : ''}>
      <CardContent className="py-2.5 px-3 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium text-foreground">{name}</p>
            {isOverdue && (
              <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4">Overdue</Badge>
            )}
          </div>
          {description && (
            <p className="text-[10px] text-muted-foreground truncate">{description}</p>
          )}
          {secondaryText && (
            <p className="text-[10px] text-muted-foreground">{secondaryText}</p>
          )}
        </div>
        {/* Complete button on right - green outline circle */}
        <button
          onClick={handleClick}
          disabled={isAnimating}
          className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
            isAnimating
              ? 'border-2 border-green-500 text-green-500 dark:text-green-400'
              : 'border-2 border-green-500 hover:bg-green-500 hover:text-white text-green-500 dark:text-green-400'
          }`}
        >
          {isAnimating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Check className="w-3.5 h-3.5" />
          )}
        </button>
      </CardContent>
    </Card>
  )
}
