'use client'

import { useState } from 'react'
import { DemoTaskItem } from './demo-task-item'
import { initialDemoTasks, demoLabels, type DemoTask } from './demo-data'

export function DemoTaskList() {
  const [tasks, setTasks] = useState<DemoTask[]>(initialDemoTasks)

  const toggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const nowCompleting = !t.isCompleted
          return {
            ...t,
            isCompleted: nowCompleting,
            isOverdue: false,
            completedBy: nowCompleting ? 'Mary' : undefined,
            completedAt: nowCompleting ? 'just now' : undefined
          }
        }
        return t
      })
    )
  }

  // Group tasks by status first, then by label within pending
  const overdueTasks = tasks.filter((t) => t.isOverdue && !t.isCompleted)
  const pendingTasks = tasks.filter((t) => !t.isOverdue && !t.isCompleted)
  const completedTasks = tasks.filter((t) => t.isCompleted)

  // Group pending tasks by label
  const pendingByLabel = pendingTasks.reduce(
    (acc, task) => {
      const labelId = task.labelId
      if (!acc[labelId]) {
        acc[labelId] = []
      }
      acc[labelId].push(task)
      return acc
    },
    {} as Record<string, DemoTask[]>
  )

  // Get ordered labels (only those that have pending tasks)
  const orderedLabels = demoLabels.filter((label) => pendingByLabel[label.id]?.length > 0)

  return (
    <div className="p-3 space-y-3 overflow-y-auto flex-1">
      {/* Welcome */}
      <div>
        <h1 className="text-base font-bold">
          <span className="text-foreground">Hi </span>
          <span className="text-blue-600 dark:text-blue-400">Mary</span>
        </h1>
        <p className="text-xs text-muted-foreground">Here&apos;s what needs doing today</p>
      </div>

      {/* Overdue Section */}
      {overdueTasks.length > 0 && (
        <div>
          <h2 className="text-[10px] font-medium text-red-600 dark:text-red-400 mb-1.5 uppercase tracking-wide">Overdue ({overdueTasks.length})</h2>
          <div className="space-y-1.5">
            {overdueTasks.map((task) => (
              <DemoTaskItem
                key={task.id}
                name={task.name}
                assignee={task.assignee}
                description={task.description}
                dueTime={task.dueTime}
                recurrence={task.recurrence}
                isCompleted={task.isCompleted}
                isOverdue={task.isOverdue}
                onToggle={() => toggleTask(task.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Pending Tasks - Grouped by Label */}
      {orderedLabels.map((label) => (
        <div key={label.id}>
          <h2 className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
            {label.name} ({pendingByLabel[label.id].length})
          </h2>
          <div className="space-y-1.5">
            {pendingByLabel[label.id].map((task) => (
              <DemoTaskItem
                key={task.id}
                name={task.name}
                assignee={task.assignee}
                description={task.description}
                dueTime={task.dueTime}
                recurrence={task.recurrence}
                isCompleted={task.isCompleted}
                isOverdue={task.isOverdue}
                onToggle={() => toggleTask(task.id)}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Completed Section */}
      {completedTasks.length > 0 && (
        <div>
          <h2 className="text-[10px] font-medium text-slate-400 mb-1.5 uppercase tracking-wide">Completed ({completedTasks.length})</h2>
          <div className="space-y-1.5">
            {completedTasks.map((task) => (
              <DemoTaskItem
                key={task.id}
                name={task.name}
                assignee={task.assignee}
                recurrence={task.recurrence}
                isCompleted={task.isCompleted}
                isOverdue={false}
                completedBy={task.completedBy}
                completedAt={task.completedAt}
                onToggle={() => toggleTask(task.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
