/**
 * Section Header Components
 *
 * Visual hierarchy for task list organization:
 * - DepartmentHeader: Most prominent (large, bold, dark line)
 * - LabelHeader: Secondary (medium, semibold, medium line)
 * - TimeHeader: Tertiary (small, regular weight, light styling)
 */

interface DepartmentHeaderProps {
  name: string
}

interface LabelHeaderProps {
  name: string
}

interface TimeHeaderProps {
  time: string
}

/**
 * Department header - most prominent, used for top-level grouping
 */
export function DepartmentHeader({ name }: DepartmentHeaderProps) {
  return (
    <div className="flex items-center gap-3 py-4 mt-8 first:mt-0">
      <h3 className="text-base font-bold text-foreground dark:text-white uppercase tracking-wide whitespace-nowrap">
        {name}
      </h3>
      <div className="flex-1 h-px bg-slate-400 dark:bg-white/50" />
    </div>
  )
}

/**
 * Label header - secondary prominence, used for sub-grouping within departments
 */
export function LabelHeader({ name }: LabelHeaderProps) {
  return (
    <div className="flex items-center gap-3 py-3 mt-4 first:mt-0">
      <span className="text-sm font-semibold text-foreground dark:text-white/90 whitespace-nowrap">{name}</span>
      <div className="flex-1 h-px bg-slate-300 dark:bg-white/40" />
    </div>
  )
}

/**
 * Time header - tertiary prominence, used for grouping by scheduled time within labels
 */
export function TimeHeader({ time }: TimeHeaderProps) {
  return (
    <div className="flex items-center gap-2 py-3 mt-2 first:mt-0">
      <span className="text-xs font-medium text-muted-foreground dark:text-white/70 whitespace-nowrap">{time}</span>
      <div className="flex-1 h-px bg-slate-200 dark:bg-white/30" />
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
    overdue: 'text-red-600 dark:text-red-400 dark:text-red-400',
    today: 'text-muted-foreground dark:text-white/90',
    completed: 'text-slate-400 dark:text-white/60'
  }

  return (
    <h2 className={`text-sm font-medium ${colorClasses[variant]} mb-3`}>
      {title} ({count})
    </h2>
  )
}
