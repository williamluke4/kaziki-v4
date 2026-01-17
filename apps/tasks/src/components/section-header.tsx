/**
 * Section Header Components
 *
 * Visual hierarchy for task list organization:
 * - DepartmentHeader: Prominent (larger, bolder, darker)
 * - LabelHeader: Subordinate (smaller, lighter, indented)
 */

interface DepartmentHeaderProps {
  name: string
  count?: number
}

interface LabelHeaderProps {
  name: string
  count?: number
}

/**
 * Department header - more prominent, used for top-level grouping
 */
export function DepartmentHeader({ name, count }: DepartmentHeaderProps) {
  return (
    <div className="flex items-center gap-3 mb-4 mt-6 first:mt-0">
      <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
        {name}
      </h3>
      <div className="flex-1 h-px bg-slate-300" />
      {count !== undefined && (
        <span className="text-sm font-medium text-slate-500">{count}</span>
      )}
    </div>
  )
}

/**
 * Label header - less prominent, used for sub-grouping within departments
 */
export function LabelHeader({ name, count }: LabelHeaderProps) {
  return (
    <div className="flex items-center gap-2 mb-2 mt-4 first:mt-0 ml-2">
      <span className="text-xs font-medium text-slate-400">{name}</span>
      <div className="flex-1 h-px bg-slate-200" />
      {count !== undefined && (
        <span className="text-xs text-slate-400">{count}</span>
      )}
    </div>
  )
}

/**
 * Time-based section header (for My Tasks OVERDUE/TODAY/COMPLETED sections)
 * These remain as they were but with consistent styling
 */
interface TimeSectionHeaderProps {
  title: string
  count: number
  variant: 'overdue' | 'today' | 'completed'
}

export function TimeSectionHeader({ title, count, variant }: TimeSectionHeaderProps) {
  const colorClasses = {
    overdue: 'text-red-600',
    today: 'text-slate-600',
    completed: 'text-slate-400'
  }

  return (
    <h2 className={`text-sm font-medium ${colorClasses[variant]} mb-3`}>
      {title} ({count})
    </h2>
  )
}
