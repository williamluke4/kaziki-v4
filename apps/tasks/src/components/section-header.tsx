/**
 * Section Header Components
 *
 * Visual hierarchy for task list organization:
 * - DepartmentHeader: Prominent (bold, dark)
 * - LabelHeader: Subordinate (bold, lighter grey)
 */

interface DepartmentHeaderProps {
  name: string
}

interface LabelHeaderProps {
  name: string
}

/**
 * Department header - most prominent, used for top-level grouping
 */
export function DepartmentHeader({ name }: DepartmentHeaderProps) {
  return (
    <div className="flex items-center gap-3 mb-4 mt-12 first:mt-0">
      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide whitespace-nowrap">
        {name}
      </h3>
      <div className="flex-1 h-px bg-slate-300" />
    </div>
  )
}

/**
 * Label header - less prominent but still bold, used for sub-grouping within departments
 */
export function LabelHeader({ name }: LabelHeaderProps) {
  return (
    <div className="flex items-center gap-3 mb-3 mt-10 first:mt-0 py-2">
      <span className="text-sm font-semibold text-slate-500 whitespace-nowrap">{name}</span>
      <div className="flex-1 h-px bg-slate-200" />
    </div>
  )
}

/**
 * Time-based section header (for My Tasks OVERDUE/TODAY/COMPLETED sections)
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
