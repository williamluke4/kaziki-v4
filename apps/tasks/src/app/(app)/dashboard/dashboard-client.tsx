'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { AlertTriangle, Trophy, TrendingDown, Check, ClipboardList } from 'lucide-react'

interface MissedTask {
  id: string
  taskName: string
  dueDate: string
  assignedTo: string
  routine: string
}

interface StaffPerformance {
  userId: string
  userName: string
  totalAssigned: number
  completedOnTime: number
  completedLate: number
  missed: number
  performanceScore: number
}

interface AdminStats {
  missedTasksYesterday: MissedTask[]
  staffRankings: {
    topPerformers: StaffPerformance[]
    lowerPerformers: StaffPerformance[]
    allStaff: StaffPerformance[]
  }
  isOrgNew: boolean
}

interface DashboardClientProps {
  user: {
    id: string
    name: string
    role: string
  }
}

export function DashboardClient({ user }: DashboardClientProps) {
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const response = await fetch('/api/admin/dashboard-stats')
        const data = await response.json()
        if (data.success) {
          setAdminStats(data.data)
        }
      } catch (err) {
        console.error('Failed to fetch admin stats:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchAdminStats()
  }, [])

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold">
          <span className="text-gray-900">Hi </span>
          <span className="text-blue-600">{user.name.split(' ')[0]}</span>
        </h1>
        <p className="text-slate-500">Here&apos;s your team overview</p>
      </div>

      {/* Quick link to My Tasks */}
      <Link href="/my-tasks">
        <Card className="hover:bg-slate-50 transition-colors cursor-pointer">
          <CardContent className="py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-slate-900">My Tasks</p>
              <p className="text-sm text-slate-500">View your personal task list</p>
            </div>
          </CardContent>
        </Card>
      </Link>

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-12 text-slate-500">
          Loading stats...
        </div>
      )}

      {/* Admin Dashboard Summary */}
      {!isLoading && adminStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tasks Missed Yesterday */}
          <Card>
            <CardContent className="pt-4">
              {adminStats.missedTasksYesterday.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-3 gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                      <h3 className="text-sm font-semibold text-slate-700 truncate">
                        {adminStats.missedTasksYesterday.length} task{adminStats.missedTasksYesterday.length !== 1 ? 's' : ''} not completed yesterday
                      </h3>
                    </div>
                    <Link
                      href="/activity?tab=missed"
                      className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap shrink-0"
                    >
                      See all
                    </Link>
                  </div>
                  <ul className="space-y-2">
                    {adminStats.missedTasksYesterday.slice(0, 5).map((task) => (
                      <li key={task.id} className="flex items-center text-sm min-w-0">
                        <span className="font-medium text-slate-800 truncate">{task.taskName}</span>
                        <span className="text-slate-400 ml-2 truncate shrink-0">• {task.assignedTo}</span>
                      </li>
                    ))}
                    {adminStats.missedTasksYesterday.length > 5 && (
                      <li className="text-xs text-slate-400 pt-1">
                        +{adminStats.missedTasksYesterday.length - 5} more not shown
                      </li>
                    )}
                  </ul>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-sm font-medium text-slate-700">All tasks yesterday complete</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Staff Rankings */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-700">Staff Performance (30 days)</h3>
              </div>

              {adminStats.isOrgNew ? (
                <p className="text-sm text-slate-400 italic">
                  Not enough data yet. Performance metrics will appear after 7 days of activity.
                </p>
              ) : adminStats.staffRankings.allStaff.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No staff with assigned tasks.</p>
              ) : (
                <>
                  {/* Top Performers */}
                  {adminStats.staffRankings.topPerformers.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs text-slate-400 mb-1">Top Performers</p>
                      <ul className="space-y-1">
                        {adminStats.staffRankings.topPerformers.map((staff, index) => (
                          <li key={staff.userId} className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2">
                              <span className="text-xs text-slate-400">{index + 1}.</span>
                              <span className="font-medium text-slate-800">{staff.userName}</span>
                            </span>
                            <span className="text-green-600 font-medium">{staff.performanceScore}%</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Lower Performers */}
                  {adminStats.staffRankings.lowerPerformers.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" />
                        Needs Improvement
                      </p>
                      <ul className="space-y-1">
                        {adminStats.staffRankings.lowerPerformers.map((staff) => (
                          <li key={staff.userId} className="flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-600">{staff.userName}</span>
                            <span className="text-amber-600 font-medium">{staff.performanceScore}%</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
