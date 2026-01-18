'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { format, addWeeks, subWeeks, addMonths, subMonths } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import {
  AlertTriangle,
  Trophy,
  TrendingDown,
  TrendingUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar,
  BarChart3,
  Lightbulb,
  Clock,
  CheckCircle2,
  XCircle,
  Building2,
  Users,
  Minus
} from 'lucide-react'
import { WeeklyDistributionChart } from '@/components/weekly-distribution-chart'
import { MonthlyCalendarHeatmap } from '@/components/monthly-calendar-heatmap'
import type {
  DayDistribution,
  WeeklyDistribution,
  MonthlyDistribution,
  RedistributionSuggestion
} from '@/lib/task-distribution'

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

interface DepartmentPerformance {
  departmentId: string
  departmentName: string
  totalTasks: number
  completedTasks: number
  completionRate: number
}

interface MostMissedTask {
  taskId: string
  taskName: string
  routineName: string
  missCount: number
}

interface StaffWorkload {
  userId: string
  userName: string
  totalAssigned: number
  completed: number
  pending: number
}

interface DayActivity {
  dayName: string
  date: string
  totalTasks: number
  completedTasks: number
  completionRate: number
}

interface WeekComparison {
  thisWeek: { total: number; completed: number; rate: number }
  lastWeek: { total: number; completed: number; rate: number }
  changePercent: number
  trend: 'up' | 'down' | 'same'
}

interface AdminStats {
  missedTasksYesterday: MissedTask[]
  staffRankings: {
    topPerformers: StaffPerformance[]
    lowerPerformers: StaffPerformance[]
    allStaff: StaffPerformance[]
  }
  departmentPerformance: DepartmentPerformance[]
  mostMissedTasks: MostMissedTask[]
  staffWorkload: StaffWorkload[]
  activityByDay: DayActivity[]
  weekComparison: WeekComparison
  isOrgNew: boolean
}

interface DashboardClientProps {
  user: {
    id: string
    name: string
    role: string
  }
  departments: { id: string; name: string }[]
  routines: { id: string; name: string }[]
}

type ViewMode = 'weekly' | 'monthly'

interface WeeklyData extends WeeklyDistribution {
  suggestions?: RedistributionSuggestion[]
}

// Helper to get color class based on completion rate
function getRateColor(rate: number): string {
  if (rate >= 80) return 'text-green-600 dark:text-green-400'
  if (rate >= 60) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-600 dark:text-red-400'
}

function getRateBgColor(rate: number): string {
  if (rate >= 80) return 'bg-green-500'
  if (rate >= 60) return 'bg-amber-500'
  return 'bg-red-500'
}

export function DashboardClient({ user, departments, routines }: DashboardClientProps) {
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Workload state
  const [viewMode, setViewMode] = useState<ViewMode>('weekly')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [routineFilter, setRoutineFilter] = useState<string>('all')
  const [isWorkloadLoading, setIsWorkloadLoading] = useState(true)
  const [weeklyData, setWeeklyData] = useState<WeeklyData | null>(null)
  const [monthlyData, setMonthlyData] = useState<MonthlyDistribution | null>(null)
  const [selectedDay, setSelectedDay] = useState<DayDistribution | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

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

  const fetchDistribution = useCallback(async () => {
    setIsWorkloadLoading(true)
    try {
      const params = new URLSearchParams({
        view: viewMode,
        date: format(currentDate, 'yyyy-MM-dd')
      })

      if (departmentFilter !== 'all') {
        params.set('departmentId', departmentFilter)
      }
      if (routineFilter !== 'all') {
        params.set('routineId', routineFilter)
      }

      const response = await fetch(`/api/admin/task-distribution?${params}`)
      const result = await response.json()

      if (result.success) {
        if (viewMode === 'weekly') {
          setWeeklyData(result.data)
          setMonthlyData(null)
        } else {
          setMonthlyData(result.data)
          setWeeklyData(null)
        }
      }
    } catch (error) {
      console.error('Failed to fetch task distribution:', error)
    } finally {
      setIsWorkloadLoading(false)
    }
  }, [viewMode, currentDate, departmentFilter, routineFilter])

  useEffect(() => {
    fetchDistribution()
  }, [fetchDistribution])

  const handlePrevious = () => {
    if (viewMode === 'weekly') {
      setCurrentDate(prev => subWeeks(prev, 1))
    } else {
      setCurrentDate(prev => subMonths(prev, 1))
    }
  }

  const handleNext = () => {
    if (viewMode === 'weekly') {
      setCurrentDate(prev => addWeeks(prev, 1))
    } else {
      setCurrentDate(prev => addMonths(prev, 1))
    }
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const handleDayClick = (day: DayDistribution) => {
    setSelectedDay(day)
    setIsModalOpen(true)
  }

  const getDateRangeLabel = () => {
    if (viewMode === 'weekly' && weeklyData) {
      return `${format(new Date(weeklyData.weekStart), 'MMM d')} - ${format(new Date(weeklyData.weekEnd), 'MMM d, yyyy')}`
    } else if (viewMode === 'monthly' && monthlyData) {
      return `${monthlyData.month} ${monthlyData.year}`
    }
    return format(currentDate, 'MMMM yyyy')
  }

  // Calculate max workload for progress bar scaling
  const maxWorkload = adminStats?.staffWorkload.reduce((max, s) => Math.max(max, s.totalAssigned), 0) || 1

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold">
          <span className="text-foreground">Hi </span>
          <span className="text-blue-600 dark:text-accent">{user.name.split(' ')[0]}</span>
        </h1>
        <p className="text-muted-foreground">Here&apos;s your team overview</p>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="text-center py-12 text-muted-foreground">
          Loading stats...
        </div>
      )}

      {/* Main Stats Grid */}
      {!isLoading && adminStats && (
        <>
          {/* Row 1: Week Comparison + Missed Yesterday + Staff Performance */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Week-over-Week Comparison */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-gray-100 dark:bg-white flex items-center justify-center shrink-0">
                    {adminStats.weekComparison.trend === 'up' ? (
                      <TrendingUp className="w-3.5 h-3.5 text-green-500 dark:text-green-400" />
                    ) : adminStats.weekComparison.trend === 'down' ? (
                      <TrendingDown className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                    ) : (
                      <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Week-over-Week</h3>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">This Week</span>
                    <span className="font-medium">{adminStats.weekComparison.thisWeek.rate}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Last Week</span>
                    <span className="font-medium text-muted-foreground">{adminStats.weekComparison.lastWeek.rate}%</span>
                  </div>
                  <div className="pt-2 border-t">
                    <div className={`text-lg font-bold flex items-center gap-1 ${
                      adminStats.weekComparison.trend === 'up' ? 'text-green-600 dark:text-green-400' :
                      adminStats.weekComparison.trend === 'down' ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                    }`}>
                      {adminStats.weekComparison.trend === 'up' && '+'}
                      {adminStats.weekComparison.trend === 'down' && '-'}
                      {adminStats.weekComparison.changePercent}%
                      <span className="text-xs font-normal text-muted-foreground ml-1">
                        ({adminStats.weekComparison.thisWeek.completed}/{adminStats.weekComparison.thisWeek.total} tasks)
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tasks Missed Yesterday */}
            <Card>
              <CardContent className="pt-4">
                {adminStats.missedTasksYesterday.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between mb-3 gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-amber-100 dark:bg-white flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                        </div>
                        <h3 className="text-sm font-semibold text-foreground truncate">
                          {adminStats.missedTasksYesterday.length} missed yesterday
                        </h3>
                      </div>
                      <Link
                        href="/activity?tab=missed"
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline whitespace-nowrap shrink-0"
                      >
                        See all
                      </Link>
                    </div>
                    <ul className="space-y-1">
                      {adminStats.missedTasksYesterday.slice(0, 3).map((task) => (
                        <li key={task.id} className="flex items-center text-xs min-w-0">
                          <span className="font-medium text-foreground truncate">{task.taskName}</span>
                        </li>
                      ))}
                      {adminStats.missedTasksYesterday.length > 3 && (
                        <li className="text-xs text-muted-foreground">
                          +{adminStats.missedTasksYesterday.length - 3} more
                        </li>
                      )}
                    </ul>
                  </>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    </div>
                    <span className="text-sm font-medium text-foreground">All tasks yesterday complete</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Staff Rankings */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-amber-100 dark:bg-white flex items-center justify-center shrink-0">
                    <Trophy className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Top Staff (30 days)</h3>
                </div>

                {adminStats.isOrgNew ? (
                  <p className="text-xs text-muted-foreground italic">
                    Metrics appear after 7 days.
                  </p>
                ) : adminStats.staffRankings.topPerformers.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No data.</p>
                ) : (
                  <ul className="space-y-1">
                    {adminStats.staffRankings.topPerformers.slice(0, 3).map((staff, index) => (
                      <li key={staff.userId} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <span className="text-muted-foreground">{index + 1}.</span>
                          <span className="font-medium text-foreground">{staff.userName}</span>
                        </span>
                        <span className="text-green-600 dark:text-green-400 font-medium">{staff.performanceScore}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Row 2: Department Performance + Most Missed Tasks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Department Performance */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-white flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Department Performance (30 days)</h3>
                </div>

                {adminStats.departmentPerformance.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">No department data.</p>
                ) : (
                  <ul className="space-y-2">
                    {adminStats.departmentPerformance.map((dept) => (
                      <li key={dept.departmentId} className="flex items-center justify-between text-sm">
                        <span className="font-medium text-foreground truncate">{dept.departmentName}</span>
                        <span className={`font-medium ${getRateColor(dept.completionRate)}`}>
                          {dept.completionRate}%
                          <span className="text-xs text-muted-foreground ml-1">
                            ({dept.completedTasks}/{dept.totalTasks})
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Top 10 Most Missed Tasks */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-white flex items-center justify-center shrink-0">
                    <XCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Most Missed Tasks (30 days)</h3>
                </div>

                {adminStats.mostMissedTasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">No missed tasks.</p>
                ) : (
                  <ul className="space-y-2">
                    {adminStats.mostMissedTasks.slice(0, 5).map((task) => (
                      <li key={task.taskId} className="flex items-center justify-between text-sm">
                        <div className="min-w-0">
                          <span className="font-medium text-foreground truncate block">{task.taskName}</span>
                          <span className="text-xs text-muted-foreground">{task.routineName}</span>
                        </div>
                        <Badge variant="destructive" className="shrink-0 ml-2">
                          {task.missCount}x
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Row 3: Staff Workload + Activity by Day */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Staff Workload Distribution */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-purple-100 dark:bg-white flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Staff Workload (30 days)</h3>
                </div>

                {adminStats.staffWorkload.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">No workload data.</p>
                ) : (
                  <ul className="space-y-3">
                    {adminStats.staffWorkload.slice(0, 5).map((staff) => (
                      <li key={staff.userId}>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="font-medium text-foreground truncate">{staff.userName}</span>
                          <span className="text-xs text-muted-foreground">{staff.totalAssigned} tasks</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 dark:bg-blue-600 rounded-full"
                            style={{ width: `${(staff.totalAssigned / maxWorkload) * 100}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
                          <span>{staff.completed} done</span>
                          <span>{staff.pending} pending</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Activity by Day of Week */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-teal-100 dark:bg-white flex items-center justify-center shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-teal-500 dark:text-teal-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Activity (Last 7 Days)</h3>
                </div>

                {adminStats.activityByDay.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">No activity data.</p>
                ) : (
                  <div className="grid grid-cols-7 gap-1">
                    {adminStats.activityByDay.map((day) => (
                      <div key={day.date} className="text-center">
                        <div className="text-xs font-medium text-muted-foreground mb-1">{day.dayName}</div>
                        <div className={`text-xs p-2 rounded ${
                          day.totalTasks === 0 ? 'bg-muted text-muted-foreground' :
                          day.completionRate >= 80 ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300' :
                          day.completionRate >= 60 ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300' :
                          'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                        }`}>
                          <div className="font-bold">{day.completedTasks}</div>
                          <div className="text-[10px]">/{day.totalTasks}</div>
                        </div>
                        <div className={`text-[10px] mt-0.5 font-medium ${getRateColor(day.completionRate)}`}>
                          {day.totalTasks > 0 ? `${day.completionRate}%` : '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Task Distribution Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Task Distribution</h2>

          <div className="flex flex-wrap gap-2">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-[140px] h-8 text-sm">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Depts</SelectItem>
                {departments.map(dept => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={routineFilter} onValueChange={setRoutineFilter}>
              <SelectTrigger className="w-[140px] h-8 text-sm">
                <SelectValue placeholder="Routine" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Routines</SelectItem>
                {routines.map(routine => (
                  <SelectItem key={routine.id} value={routine.id}>
                    {routine.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
              <Button
                variant={viewMode === 'weekly' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('weekly')}
                className="h-7 px-2 gap-1"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Week
              </Button>
              <Button
                variant={viewMode === 'monthly' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('monthly')}
                className="h-7 px-2 gap-1"
              >
                <Calendar className="w-3.5 h-3.5" />
                Month
              </Button>
            </div>

            <div className="flex items-center gap-1 ml-2">
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={handlePrevious}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={handleToday}>
                Today
              </Button>
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={handleNext}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <span className="text-sm font-medium text-muted-foreground">
            {getDateRangeLabel()}
          </span>
        </div>

        {isWorkloadLoading && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Loading distribution...
            </CardContent>
          </Card>
        )}

        {!isWorkloadLoading && viewMode === 'weekly' && weeklyData && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card>
                <CardContent className="pt-3 pb-3">
                  <div className="text-xl font-bold text-foreground">{weeklyData.totalTasks}</div>
                  <div className="text-xs text-muted-foreground">Total Tasks</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-3 pb-3">
                  <div className="text-xl font-bold text-foreground">{weeklyData.averageTasksPerDay}</div>
                  <div className="text-xs text-muted-foreground">Avg per Day</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-3 pb-3">
                  <div className="text-xl font-bold text-foreground">{weeklyData.overloadThreshold}</div>
                  <div className="text-xs text-muted-foreground">Overload Threshold</div>
                </CardContent>
              </Card>
              <Card className={weeklyData.overloadedDays > 0 ? 'border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/30' : ''}>
                <CardContent className="pt-3 pb-3">
                  <div className={`text-xl font-bold ${weeklyData.overloadedDays > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                    {weeklyData.overloadedDays}
                  </div>
                  <div className="text-xs text-muted-foreground">Overloaded Days</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="pt-4">
                <WeeklyDistributionChart
                  days={weeklyData.days}
                  overloadThreshold={weeklyData.overloadThreshold}
                  onDayClick={handleDayClick}
                />
              </CardContent>
            </Card>

            {weeklyData.suggestions && weeklyData.suggestions.length > 0 && (
              <Card className="border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/30">
                <CardHeader className="pb-2 pt-4">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-foreground">Redistribution Suggestions</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <ul className="space-y-2">
                    {weeklyData.suggestions.map((suggestion, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-medium text-foreground">{suggestion.taskName}</span>
                          <p className="text-xs text-muted-foreground">{suggestion.reason}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {!isWorkloadLoading && viewMode === 'monthly' && monthlyData && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Card>
                <CardContent className="pt-3 pb-3">
                  <div className="text-xl font-bold text-foreground">{monthlyData.totalTasks}</div>
                  <div className="text-xs text-muted-foreground">Total Tasks</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-3 pb-3">
                  <div className="text-xl font-bold text-foreground">{monthlyData.averageTasksPerDay}</div>
                  <div className="text-xs text-muted-foreground">Avg per Day</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-3 pb-3">
                  <div className="text-xl font-bold text-foreground">{monthlyData.overloadThreshold}</div>
                  <div className="text-xs text-muted-foreground">Overload Threshold</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="pt-4">
                <MonthlyCalendarHeatmap
                  weeks={monthlyData.weeks}
                  month={monthlyData.month}
                  year={monthlyData.year}
                  onDayClick={handleDayClick}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Day Detail Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedDay && format(new Date(selectedDay.date), 'EEEE, MMMM d, yyyy')}
              {selectedDay?.isOverloaded && (
                <Badge variant="destructive" className="ml-2">Overloaded</Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {selectedDay && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-muted rounded-lg p-2">
                  <div className="text-lg font-bold">{selectedDay.totalTasks}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
                <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-2">
                  <div className="text-lg font-bold text-green-700 dark:text-green-400">{selectedDay.completedTasks}</div>
                  <div className="text-xs text-muted-foreground">Completed</div>
                </div>
                <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-2">
                  <div className="text-lg font-bold text-blue-700 dark:text-blue-400">{selectedDay.pendingTasks}</div>
                  <div className="text-xs text-muted-foreground">Pending</div>
                </div>
              </div>

              {selectedDay.tasks.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Tasks</h4>
                  <ul className="space-y-2">
                    {selectedDay.tasks.map(task => (
                      <li
                        key={task.instanceId}
                        className="flex items-center justify-between p-3 bg-muted rounded-lg"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" />
                          ) : task.status === 'incomplete' ? (
                            <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="font-medium text-sm truncate">{task.name}</div>
                            <div className="text-xs text-muted-foreground truncate">
                              {task.assignedTo} - {task.routineName}
                            </div>
                          </div>
                        </div>
                        {task.scheduledTime && (
                          <Badge variant="outline" className="shrink-0 ml-2">
                            {task.scheduledTime}
                          </Badge>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">No tasks scheduled for this day</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
