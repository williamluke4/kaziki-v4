'use client'

import { useState } from 'react'
import { PhoneFrame } from './phone-frame'
import { DemoTaskList } from './demo-task-list'
import { DemoCalendar } from './demo-calendar'
import { LayoutDashboard, Calendar } from 'lucide-react'

type DemoView = 'dashboard' | 'calendar'

export function DemoContainer() {
  const [view, setView] = useState<DemoView>('dashboard')

  return (
    <PhoneFrame>
      {/* Demo App Header */}
      <div className="bg-card border-b border-gray-200 px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <img src="/logo-tasks.svg" alt="" className="w-5 h-5" />
          <span className="text-lg font-bold">
            <span className="text-foreground">Kaziki</span><span className="text-blue-600 dark:text-blue-400">Tasks</span>
          </span>
        </div>
        {/* Avatar placeholder */}
        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">M</span>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden bg-muted flex flex-col">
        {view === 'dashboard' ? <DemoTaskList /> : <DemoCalendar />}
      </div>

      {/* Bottom Navigation */}
      <div className="bg-card border-t border-gray-200 px-6 py-2 flex justify-around flex-shrink-0">
        <button
          onClick={() => setView('dashboard')}
          className={`flex flex-col items-center gap-0.5 py-1 px-4 rounded-lg transition-colors ${
            view === 'dashboard' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 hover:text-muted-foreground'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-medium">Tasks</span>
        </button>
        <button
          onClick={() => setView('calendar')}
          className={`flex flex-col items-center gap-0.5 py-1 px-4 rounded-lg transition-colors ${
            view === 'calendar' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 hover:text-muted-foreground'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-medium">Calendar</span>
        </button>
      </div>
    </PhoneFrame>
  )
}
