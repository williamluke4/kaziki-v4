'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Check, Loader2, Clock, MoreVertical, Pencil, Trash2 } from 'lucide-react'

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
  // Edit functionality props
  taskId?: string
  canEdit?: boolean
  onEdit?: (taskId: string) => void
  onDelete?: (taskId: string) => void
  // Batch selection props
  selectionMode?: boolean
  isSelected?: boolean
  onSelectionChange?: (selected: boolean) => void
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
  onComplete,
  taskId,
  canEdit = false,
  onEdit,
  onDelete,
  selectionMode = false,
  isSelected = false,
  onSelectionChange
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

  const showEditMenu = canEdit && taskId && (onEdit || onDelete)

  // Same card structure for both completed and pending - matching Manage Tasks exactly
  return (
    <Card className={`text-[16px] ${isCompleted ? 'opacity-60' : ''} ${isOverdue ? 'border-red-200 bg-red-50' : ''} ${isSelected ? 'ring-2 ring-primary' : ''}`}>
      <CardContent className="py-3 sm:py-4 px-3 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Selection checkbox - shown in batch edit mode */}
          {selectionMode && (
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelectionChange?.(checked === true)}
              className="shrink-0"
            />
          )}

          <div className="flex-1 min-w-0">
            <h3 className={`font-medium ${isCompleted ? 'text-slate-500' : 'text-slate-900'}`}>
              {name}
            </h3>
            {description && (
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{description}</p>
            )}

            {/* Show completion info if completed */}
            {isCompleted && completedBy && completedAt && (
              <p className="text-xs sm:text-sm text-green-600 mt-1">
                Completed by {completedBy} · {completedAt}
              </p>
            )}

            <div className="flex items-center gap-1 sm:gap-1.5 mt-1 sm:mt-1.5 flex-wrap text-xs sm:text-sm text-slate-500">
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
                    <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5" />
                    {dueTime}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Edit menu - three dots, left of complete button */}
          {showEditMenu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="shrink-0 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Task options"
                >
                  <MoreVertical className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onEdit && (
                  <DropdownMenuItem onClick={() => onEdit(taskId)}>
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem
                    onClick={() => onDelete(taskId)}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Complete button on right - single circle with tick */}
          <button
            onClick={handleClick}
            disabled={showLoading}
            className={`shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-colors ${
              isCompleted
                ? 'bg-green-500 text-white cursor-default'
                : showLoading
                ? 'border-2 border-green-500 text-green-500 cursor-wait'
                : 'border-2 border-green-500 hover:bg-green-500 hover:text-white text-green-500 cursor-pointer'
            }`}
            title={isCompleted ? 'Completed' : 'Complete task'}
          >
            {showLoading ? (
              <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
            ) : (
              <Check className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
