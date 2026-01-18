'use client'

import { useMemo } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { DayDistribution } from '@/lib/task-distribution'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

interface WeeklyDistributionChartProps {
  days: DayDistribution[]
  overloadThreshold: number
  onDayClick: (day: DayDistribution) => void
}

export function WeeklyDistributionChart({
  days,
  overloadThreshold,
  onDayClick
}: WeeklyDistributionChartProps) {
  const chartData: ChartData<'bar'> = useMemo(() => ({
    labels: days.map(d => `${d.dayName}\n${d.dayOfMonth}`),
    datasets: [
      {
        label: 'Completed',
        data: days.map(d => d.completedTasks),
        backgroundColor: 'rgba(34, 197, 94, 0.8)', // green-500
        borderRadius: 4,
        borderSkipped: false
      },
      {
        label: 'Pending',
        data: days.map(d => d.pendingTasks),
        backgroundColor: days.map(d =>
          d.isOverloaded ? 'rgba(239, 68, 68, 0.8)' : 'rgba(59, 130, 246, 0.8)' // red-500 or blue-500
        ),
        borderRadius: 4,
        borderSkipped: false
      }
    ]
  }), [days])

  const chartOptions: ChartOptions<'bar'> = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          boxWidth: 12,
          padding: 16,
          font: { size: 12 }
        }
      },
      tooltip: {
        callbacks: {
          title: (items) => {
            const index = items[0].dataIndex
            const day = days[index]
            return `${day.dayName}, ${day.dayOfMonth}`
          },
          afterTitle: (items) => {
            const index = items[0].dataIndex
            const day = days[index]
            if (day.isOverloaded) {
              return `Overloaded (>${overloadThreshold} tasks)`
            }
            return ''
          },
          footer: (items) => {
            const index = items[0].dataIndex
            const day = days[index]
            return `Total: ${day.totalTasks} tasks`
          }
        }
      }
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: {
          font: { size: 11 },
          callback: function(value, index) {
            const day = days[index]
            return [day.dayName, day.dayOfMonth.toString()]
          }
        }
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: 'rgba(0, 0, 0, 0.05)' },
        ticks: {
          stepSize: 1,
          font: { size: 11 }
        }
      }
    },
    onClick: (event, elements) => {
      if (elements.length > 0) {
        const index = elements[0].index
        onDayClick(days[index])
      }
    },
    onHover: (event, elements) => {
      const canvas = event.native?.target as HTMLCanvasElement
      if (canvas) {
        canvas.style.cursor = elements.length > 0 ? 'pointer' : 'default'
      }
    }
  }), [days, overloadThreshold, onDayClick])

  return (
    <div className="h-[300px] w-full">
      <Bar data={chartData} options={chartOptions} />
    </div>
  )
}
