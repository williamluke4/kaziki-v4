'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import {
  Settings,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock,
  Rss
} from 'lucide-react'
import { formatDistanceToNow, startOfMonth, endOfMonth, format } from 'date-fns'
import { CalendarGrid } from '@/components/calendar-grid'

interface EventType {
  id: string
  name: string
  color: string
}

interface CalendarFeed {
  id: string
  name: string
  url: string
  syncIntervalMinutes: number
  lastSyncAt: string | null
  lastSyncStatus: string | null
  lastSyncError: string | null
  isActive: boolean
  eventType: EventType
}

interface CalendarEvent {
  id: string
  title: string
  description: string | null
  startDate: string
  endDate: string
  allDay: boolean
  eventType: EventType
  user: { id: string; name: string } | null
}

export default function CalendarPage() {
  const [feeds, setFeeds] = useState<CalendarFeed[]>([])
  const [eventTypes, setEventTypes] = useState<EventType[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(new Date())

  // Settings dialog
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Add feed dialog (within settings)
  const [addFeedOpen, setAddFeedOpen] = useState(false)
  const [newFeedName, setNewFeedName] = useState('')
  const [newFeedUrl, setNewFeedUrl] = useState('')
  const [newFeedEventType, setNewFeedEventType] = useState('')
  const [newFeedInterval, setNewFeedInterval] = useState('15')
  const [isCreatingFeed, setIsCreatingFeed] = useState(false)

  // Edit feed dialog
  const [editingFeed, setEditingFeed] = useState<CalendarFeed | null>(null)
  const [editFeedName, setEditFeedName] = useState('')
  const [editFeedUrl, setEditFeedUrl] = useState('')
  const [editFeedEventType, setEditFeedEventType] = useState('')
  const [editFeedInterval, setEditFeedInterval] = useState('15')

  // Add event type dialog (within settings)
  const [addEventTypeOpen, setAddEventTypeOpen] = useState(false)
  const [newEventTypeName, setNewEventTypeName] = useState('')
  const [newEventTypeColor, setNewEventTypeColor] = useState('#3b82f6')
  const [isCreatingEventType, setIsCreatingEventType] = useState(false)

  // Preset colors for event types (darker shades for white text legibility)
  const presetColors = [
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Green', value: '#22c55e' },
    { name: 'Yellow', value: '#ca8a04' },
    { name: 'Orange', value: '#f97316' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Purple', value: '#a855f7' },
    { name: 'Teal', value: '#14b8a6' },
    { name: 'Grey', value: '#64748b' },
    { name: 'Coral', value: '#ef4444' }
  ]

  // Add event dialog
  const [addEventOpen, setAddEventOpen] = useState(false)
  const [newEventTypeId, setNewEventTypeId] = useState('')
  const [newEventTitle, setNewEventTitle] = useState('')
  const [newEventDescription, setNewEventDescription] = useState('')
  const [newEventStartDate, setNewEventStartDate] = useState('')
  const [newEventEndDate, setNewEventEndDate] = useState('')
  const [isCreatingEvent, setIsCreatingEvent] = useState(false)
  const [eventError, setEventError] = useState('')

  // View/edit event dialog
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [viewEventOpen, setViewEventOpen] = useState(false)

  // Syncing state
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set())

  const [error, setError] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    fetchEvents()
  }, [currentMonth])

  const fetchData = async () => {
    try {
      const [feedsRes, eventTypesRes] = await Promise.all([
        fetch('/api/feeds'),
        fetch('/api/event-types')
      ])

      const [feedsData, eventTypesData] = await Promise.all([
        feedsRes.json(),
        eventTypesRes.json()
      ])

      if (feedsData.success) setFeeds(feedsData.data)
      if (eventTypesData.success) setEventTypes(eventTypesData.data)
    } catch (err) {
      console.error('Failed to fetch data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchEvents = async () => {
    try {
      const start = startOfMonth(currentMonth)
      const end = endOfMonth(currentMonth)

      const response = await fetch(
        `/api/events?start=${start.toISOString()}&end=${end.toISOString()}`
      )
      const data = await response.json()

      if (data.success) {
        setEvents(data.data)
      }
    } catch (err) {
      console.error('Failed to fetch events:', err)
    }
  }

  // Feed management
  const handleCreateFeed = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newFeedName || !newFeedUrl || !newFeedEventType) {
      setError('Please fill in all required fields')
      return
    }

    setIsCreatingFeed(true)
    setError('')

    try {
      const response = await fetch('/api/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newFeedName,
          url: newFeedUrl,
          eventTypeId: newFeedEventType,
          syncIntervalMinutes: parseInt(newFeedInterval)
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create feed')
        return
      }

      setFeeds([...feeds, data.data])
      setAddFeedOpen(false)
      resetFeedForm()
      toast.success('Feed added successfully')
      handleSync(data.data.id)
    } catch {
      setError('Something went wrong')
    } finally {
      setIsCreatingFeed(false)
    }
  }

  const resetFeedForm = () => {
    setNewFeedName('')
    setNewFeedUrl('')
    setNewFeedEventType('')
    setNewFeedInterval('15')
    setError('')
  }

  const handleSync = async (feedId: string) => {
    setSyncingIds(prev => new Set(prev).add(feedId))

    try {
      const response = await fetch(`/api/feeds/${feedId}/sync`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        setFeeds(feeds.map(f => f.id === feedId ? data.data.feed : f))
        toast.success(`Synced ${data.data.synced.total} events`)
        fetchEvents()
      } else {
        toast.error(data.error || 'Sync failed')
        fetchData()
      }
    } catch {
      toast.error('Sync failed')
    } finally {
      setSyncingIds(prev => {
        const next = new Set(prev)
        next.delete(feedId)
        return next
      })
    }
  }

  const handleDeleteFeed = async (feedId: string) => {
    try {
      const response = await fetch(`/api/feeds/${feedId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setFeeds(feeds.filter(f => f.id !== feedId))
        toast.success('Feed deleted')
      } else {
        toast.error(data.error || 'Failed to delete')
      }
    } catch {
      toast.error('Failed to delete')
    }
  }

  const openEditFeed = (feed: CalendarFeed) => {
    setEditingFeed(feed)
    setEditFeedName(feed.name)
    setEditFeedUrl(feed.url)
    setEditFeedEventType(feed.eventType.id)
    setEditFeedInterval(feed.syncIntervalMinutes.toString())
  }

  const handleUpdateFeed = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingFeed) return

    setIsCreatingFeed(true)

    try {
      const response = await fetch(`/api/feeds/${editingFeed.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editFeedName,
          url: editFeedUrl,
          eventTypeId: editFeedEventType,
          syncIntervalMinutes: parseInt(editFeedInterval)
        })
      })

      const data = await response.json()

      if (data.success) {
        setFeeds(feeds.map(f => f.id === editingFeed.id ? data.data : f))
        setEditingFeed(null)
        toast.success('Feed updated')
      } else {
        toast.error(data.error || 'Failed to update')
      }
    } catch {
      toast.error('Failed to update')
    } finally {
      setIsCreatingFeed(false)
    }
  }

  // Event type management
  const handleCreateEventType = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newEventTypeName) {
      return
    }

    setIsCreatingEventType(true)

    try {
      const response = await fetch('/api/event-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newEventTypeName,
          color: newEventTypeColor
        })
      })

      const data = await response.json()

      if (data.success) {
        setEventTypes([...eventTypes, data.data])
        setAddEventTypeOpen(false)
        setNewEventTypeName('')
        setNewEventTypeColor('#3b82f6')
        toast.success('Event type created')
      }
    } catch {
      toast.error('Failed to create event type')
    } finally {
      setIsCreatingEventType(false)
    }
  }

  const handleDeleteEventType = async (id: string) => {
    try {
      const response = await fetch(`/api/event-types/${id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setEventTypes(eventTypes.filter(et => et.id !== id))
        toast.success('Event type deleted')
      } else {
        toast.error(data.error || 'Failed to delete')
      }
    } catch {
      toast.error('Failed to delete')
    }
  }

  // Event management
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newEventTypeId || !newEventTitle || !newEventStartDate) {
      setEventError('Event type, title, and start date are required')
      return
    }

    setIsCreatingEvent(true)
    setEventError('')

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventTypeId: newEventTypeId,
          title: newEventTitle,
          description: newEventDescription || null,
          startDate: newEventStartDate,
          endDate: newEventEndDate || newEventStartDate,
          allDay: true
        })
      })

      const data = await response.json()

      if (!data.success) {
        setEventError(data.error || 'Failed to create event')
        return
      }

      setEvents([...events, data.data])
      setAddEventOpen(false)
      resetEventForm()
      toast.success('Event created')
    } catch {
      setEventError('Something went wrong')
    } finally {
      setIsCreatingEvent(false)
    }
  }

  const resetEventForm = () => {
    setNewEventTypeId('')
    setNewEventTitle('')
    setNewEventDescription('')
    setNewEventStartDate('')
    setNewEventEndDate('')
    setEventError('')
  }

  const handleDeleteEvent = async (eventId: string) => {
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setEvents(events.filter(e => e.id !== eventId))
        setViewEventOpen(false)
        setSelectedEvent(null)
        toast.success('Event deleted')
      } else {
        toast.error(data.error || 'Failed to delete')
      }
    } catch {
      toast.error('Failed to delete')
    }
  }

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event)
    setViewEventOpen(true)
  }

  const handleDayClick = (date: Date) => {
    setNewEventStartDate(format(date, 'yyyy-MM-dd'))
    setNewEventEndDate('')
    setAddEventOpen(true)
  }

  const getSyncStatusIcon = (feed: CalendarFeed) => {
    if (!feed.lastSyncAt) {
      return <Clock className="w-4 h-4 text-muted-foreground" />
    }
    if (feed.lastSyncStatus === 'success') {
      return <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />
    }
    return <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400" />
  }

  const getLastSyncText = (feed: CalendarFeed) => {
    if (!feed.lastSyncAt) return 'Never synced'
    return `Last synced ${formatDistanceToNow(new Date(feed.lastSyncAt), { addSuffix: true })}`
  }

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Calendar</h1>
          <p className="text-muted-foreground">Manage events and schedules</p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setSettingsOpen(true)}>
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline ml-1">Settings</span>
          </Button>
          <Button onClick={() => setAddEventOpen(true)}>
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline ml-2">Add Event</span>
          </Button>
        </div>
      </div>

      {/* Calendar Grid - Always Visible */}
      <CalendarGrid
        events={events}
        currentMonth={currentMonth}
        onMonthChange={setCurrentMonth}
        onEventClick={handleEventClick}
        onDayClick={handleDayClick}
      />

      {/* Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Calendar Settings</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Event Types Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-medium">Event Types</h3>
                <Button size="sm" onClick={() => setAddEventTypeOpen(true)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Type
                </Button>
              </div>

              {eventTypes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No event types yet. Create one to start adding events.</p>
              ) : (
                <div className="space-y-2">
                  {eventTypes.map(et => (
                    <div key={et.id} className="flex items-center justify-between py-2 px-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: et.color }}
                        />
                        <span className="font-medium">{et.name}</span>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete event type?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will delete &quot;{et.name}&quot;. Events using this type will also be affected.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteEventType(et.id)}
                              className="bg-red-500 hover:bg-red-600"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Calendar Feeds Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-medium">External Feeds</h3>
                <Button size="sm" onClick={() => setAddFeedOpen(true)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Feed
                </Button>
              </div>

              {feeds.length === 0 ? (
                <div className="text-center py-6 bg-muted rounded-lg">
                  <Rss className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    No external feeds. Add an iCal feed to sync events.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {feeds.map(feed => (
                    <Card key={feed.id}>
                      <CardContent className="py-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-foreground">{feed.name}</h4>
                              <Badge
                                variant="outline"
                                style={{
                                  borderColor: feed.eventType.color,
                                  color: feed.eventType.color
                                }}
                              >
                                {feed.eventType.name}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1 truncate">
                              {feed.url}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                {getSyncStatusIcon(feed)}
                                {getLastSyncText(feed)}
                              </span>
                            </div>
                            {feed.lastSyncStatus === 'failed' && feed.lastSyncError && (
                              <p className="text-sm text-red-500 dark:text-red-400 mt-1">
                                Error: {feed.lastSyncError}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSync(feed.id)}
                              disabled={syncingIds.has(feed.id)}
                            >
                              <RefreshCw className={`w-4 h-4 ${syncingIds.has(feed.id) ? 'animate-spin' : ''}`} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditFeed(feed)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete feed?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will delete &quot;{feed.name}&quot;. Synced events will remain.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteFeed(feed.id)}
                                    className="bg-red-500 hover:bg-red-600"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Event Type Dialog */}
      <Dialog open={addEventTypeOpen} onOpenChange={setAddEventTypeOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Event Type</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateEventType} className="space-y-4">
            <div>
              <Label htmlFor="event-type-name">Name</Label>
              <Input
                id="event-type-name"
                value={newEventTypeName}
                onChange={(e) => setNewEventTypeName(e.target.value)}
                placeholder="e.g., Guest Stays"
                className="mt-1"
              />
            </div>

            <div>
              <Label>Color</Label>
              <div className="grid grid-cols-5 gap-2 mt-2">
                {presetColors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setNewEventTypeColor(color.value)}
                    className={`w-10 h-10 rounded-full border-2 transition-all ${
                      newEventTypeColor === color.value
                        ? 'border-slate-900 scale-110'
                        : 'border-transparent hover:border-slate-300'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAddEventTypeOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingEventType}>
                {isCreatingEventType ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Feed Dialog */}
      <Dialog open={addFeedOpen} onOpenChange={(open) => {
        setAddFeedOpen(open)
        if (!open) resetFeedForm()
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Calendar Feed</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateFeed} className="space-y-4">
            <div>
              <Label htmlFor="feed-name">Name</Label>
              <Input
                id="feed-name"
                value={newFeedName}
                onChange={(e) => setNewFeedName(e.target.value)}
                placeholder="e.g., Bookings from Airbnb"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="feed-url">iCal URL</Label>
              <Input
                id="feed-url"
                type="url"
                value={newFeedUrl}
                onChange={(e) => setNewFeedUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1"
              />
            </div>

            <div>
              <Label>Event Type</Label>
              <div className="flex gap-2 mt-1">
                <Select value={newFeedEventType} onValueChange={setNewFeedEventType}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.map(et => (
                      <SelectItem key={et.id} value={et.id}>
                        <span className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: et.color }}
                          />
                          {et.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setAddEventTypeOpen(true)}
                >
                  +
                </Button>
              </div>
            </div>

            <div>
              <Label>Sync Interval</Label>
              <Select value={newFeedInterval} onValueChange={setNewFeedInterval}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">Every 15 minutes</SelectItem>
                  <SelectItem value="30">Every 30 minutes</SelectItem>
                  <SelectItem value="60">Every hour</SelectItem>
                  <SelectItem value="360">Every 6 hours</SelectItem>
                  <SelectItem value="1440">Every 24 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAddFeedOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingFeed}>
                {isCreatingFeed ? 'Adding...' : 'Add Feed'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Feed Dialog */}
      <Dialog open={!!editingFeed} onOpenChange={(open) => !open && setEditingFeed(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Feed</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateFeed} className="space-y-4">
            <div>
              <Label htmlFor="edit-feed-name">Name</Label>
              <Input
                id="edit-feed-name"
                value={editFeedName}
                onChange={(e) => setEditFeedName(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="edit-feed-url">iCal URL</Label>
              <Input
                id="edit-feed-url"
                type="url"
                value={editFeedUrl}
                onChange={(e) => setEditFeedUrl(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label>Event Type</Label>
              <Select value={editFeedEventType} onValueChange={setEditFeedEventType}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {eventTypes.map(et => (
                    <SelectItem key={et.id} value={et.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: et.color }}
                        />
                        {et.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Sync Interval</Label>
              <Select value={editFeedInterval} onValueChange={setEditFeedInterval}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">Every 15 minutes</SelectItem>
                  <SelectItem value="30">Every 30 minutes</SelectItem>
                  <SelectItem value="60">Every hour</SelectItem>
                  <SelectItem value="360">Every 6 hours</SelectItem>
                  <SelectItem value="1440">Every 24 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingFeed(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingFeed}>
                {isCreatingFeed ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Event Dialog */}
      <Dialog open={addEventOpen} onOpenChange={(open) => {
        setAddEventOpen(open)
        if (!open) resetEventForm()
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Event</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateEvent} className="space-y-4">
            <div>
              <Label>Event Type</Label>
              <Select value={newEventTypeId} onValueChange={setNewEventTypeId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {eventTypes.map(et => (
                    <SelectItem key={et.id} value={et.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: et.color }}
                        />
                        {et.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {eventTypes.length === 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  <button
                    type="button"
                    className="text-blue-500 dark:text-blue-400 hover:underline"
                    onClick={() => {
                      setAddEventOpen(false)
                      setSettingsOpen(true)
                    }}
                  >
                    Create an event type first
                  </button>
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="event-title">Title</Label>
              <Input
                id="event-title"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="e.g., Guest arrival - Smith family"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="event-description">Description (optional)</Label>
              <Textarea
                id="event-description"
                value={newEventDescription}
                onChange={(e) => setNewEventDescription(e.target.value)}
                placeholder="Additional details..."
                className="mt-1"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="event-start">Start Date</Label>
                <Input
                  id="event-start"
                  type="date"
                  value={newEventStartDate}
                  onChange={(e) => setNewEventStartDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="event-end">End Date (optional)</Label>
                <Input
                  id="event-end"
                  type="date"
                  value={newEventEndDate}
                  onChange={(e) => setNewEventEndDate(e.target.value)}
                  min={newEventStartDate}
                  className="mt-1"
                />
              </div>
            </div>

            {eventError && <p className="text-red-500 dark:text-red-400 text-sm">{eventError}</p>}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAddEventOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingEvent || eventTypes.length === 0}>
                {isCreatingEvent ? 'Creating...' : 'Create Event'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Event Dialog */}
      <Dialog open={viewEventOpen} onOpenChange={setViewEventOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: selectedEvent?.eventType.color }}
              />
              {selectedEvent?.title}
            </DialogTitle>
          </DialogHeader>

          {selectedEvent && (
            <div className="space-y-4">
              <div>
                <Label className="text-muted-foreground">Type</Label>
                <p className="font-medium">{selectedEvent.eventType.name}</p>
              </div>

              <div>
                <Label className="text-muted-foreground">Date</Label>
                <p className="font-medium">
                  {format(new Date(selectedEvent.startDate), 'MMM d, yyyy')}
                  {selectedEvent.startDate !== selectedEvent.endDate && (
                    <> — {format(new Date(selectedEvent.endDate), 'MMM d, yyyy')}</>
                  )}
                </p>
              </div>

              {selectedEvent.description && (
                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="text-foreground">{selectedEvent.description}</p>
                </div>
              )}

              {selectedEvent.user && (
                <div>
                  <Label className="text-muted-foreground">Created by</Label>
                  <p className="text-foreground">{selectedEvent.user.name}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="text-red-500 dark:text-red-400">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete event?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete &quot;{selectedEvent.title}&quot;.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDeleteEvent(selectedEvent.id)}
                        className="bg-red-500 hover:bg-red-600"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <Button variant="outline" onClick={() => setViewEventOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
