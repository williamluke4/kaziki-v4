'use client'

import { Card, CardContent } from '@/components/ui/card'

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
        <p className="text-slate-500">View events and schedule</p>
      </div>

      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-slate-500">
            No events yet. Add events like guest stays or days off.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
